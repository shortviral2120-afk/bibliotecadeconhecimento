-- Biblioteca de Conhecimento: busca e gravações usadas pelas telas.
-- Rode depois do 01-tabelas.sql. Pode rodar mais de uma vez.

begin;

-- Tira acentos e maiúsculas sem mudar o tamanho do texto, para a posição achada
-- na busca valer também no texto original.
create or replace function public.normalizar(texto text)
returns text language sql immutable set search_path = ''
as $$
  select lower(translate(texto,
    'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑáàâãäéèêëíìîïóòôõöúùûüçñ',
    'AAAAAEEEEIIIIOOOOOUUUUCNaaaaaeeeeiiiiooooouuuucn'));
$$;

-- Cópia pronta para busca: normalizar textos longos a cada pesquisa seria lento.
alter table public.transcricoes add column if not exists texto_busca text
  generated always as (public.normalizar(texto)) stored;

create or replace function public.resumo_modulos()
returns jsonb language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', m.id, 'nome', m.nome, 'descricao', m.descricao, 'geral', m.geral,
    'ideias', (select count(*) from public.ideias i where i.modulo_id = m.id),
    'transcricoes', (select count(*) from public.transcricoes_modulos tm where tm.modulo_id = m.id)
  ) order by m.ordem, m.nome), '[]')
  from public.modulos m;
$$;

create or replace function public.conteudo_modulo(p_id uuid)
returns jsonb language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'id', m.id, 'nome', m.nome, 'descricao', m.descricao,
    'ideias', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', i.id, 'titulo', i.titulo, 'explicacao', i.explicacao,
        'trecho_original', i.trecho_original, 'favorita', i.favorita,
        'fonte', case when t.id is not null then
          jsonb_build_object('id', t.id, 'titulo', t.titulo, 'link', t.link) end
      ) order by i.favorita desc, i.criada_em desc), '[]')
      from public.ideias i
      left join public.transcricoes t on t.id = i.transcricao_id
      where i.modulo_id = m.id),
    'transcricoes', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', t.id, 'titulo', t.titulo, 'link', t.link, 'tipo_fonte', t.tipo_fonte,
        'organizada', t.organizada, 'criada_em', t.criada_em
      ) order by t.criada_em desc), '[]')
      from public.transcricoes_modulos tm
      join public.transcricoes t on t.id = tm.transcricao_id
      where tm.modulo_id = m.id))
  from public.modulos m
  where m.id = p_id;
$$;

create or replace function public.recorte(original text, busca text, frase text, palavra text)
returns text language sql immutable set search_path = ''
as $$
  select substr(original, greatest(1, coalesce(
    nullif(strpos(busca, frase), 0), nullif(strpos(busca, palavra), 0), 1) - 60), 200);
$$;

-- Acha o que contém todas as palavras; título e frase exata vêm primeiro.
create or replace function public.buscar(p_termo text)
returns jsonb language plpgsql stable set search_path = ''
as $$
declare
  frase text := btrim(regexp_replace(public.normalizar(p_termo), '\s+', ' ', 'g'));
  palavras text[] := regexp_split_to_array(frase, ' ');
  achadas_ideias jsonb;
  achadas_transcricoes jsonb;
begin
  if frase = '' then
    return '{"ideias": [], "transcricoes": []}';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', a.id, 'titulo', a.titulo, 'detalhe', a.nome,
    'trecho', public.recorte(a.corpo, a.corpo_busca, frase, palavras[1])
  ) order by a.peso, a.criada_em desc), '[]')
  into achadas_ideias
  from (
    select b.*, m.nome,
      case when strpos(b.titulo_busca, frase) > 0 then 0
           when strpos(b.corpo_busca, frase) > 0 then 1 else 2 end as peso
    from (
      select i.id, i.titulo, i.criada_em, i.modulo_id,
        i.explicacao || ' ' || i.trecho_original as corpo,
        public.normalizar(i.titulo) as titulo_busca,
        public.normalizar(i.explicacao || ' ' || i.trecho_original) as corpo_busca
      from public.ideias i
    ) b
    join public.modulos m on m.id = b.modulo_id
    where not exists (
      select 1 from unnest(palavras) p
      where strpos(b.titulo_busca, p) = 0 and strpos(b.corpo_busca, p) = 0)
    order by peso, b.criada_em desc
    limit 50
  ) a;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', a.id, 'titulo', a.titulo, 'detalhe', a.tipo_fonte,
    'trecho', public.recorte(a.texto, a.texto_busca, frase, palavras[1])
  ) order by a.peso, a.criada_em desc), '[]')
  into achadas_transcricoes
  from (
    select t.*,
      case when strpos(public.normalizar(t.titulo), frase) > 0 then 0
           when strpos(t.texto_busca, frase) > 0 then 1 else 2 end as peso
    from public.transcricoes t
    where not exists (
      select 1 from unnest(palavras) p
      where strpos(public.normalizar(t.titulo), p) = 0 and strpos(t.texto_busca, p) = 0)
    order by peso, t.criada_em desc
    limit 50
  ) a;

  return jsonb_build_object('ideias', achadas_ideias, 'transcricoes', achadas_transcricoes);
end;
$$;

-- Sem módulo escolhido, a transcrição fica no Geral.
create or replace function public.definir_modulos(p_transcricao uuid, p_modulos uuid[])
returns void language plpgsql set search_path = ''
as $$
begin
  delete from public.transcricoes_modulos where transcricao_id = p_transcricao;
  insert into public.transcricoes_modulos (transcricao_id, modulo_id)
  select p_transcricao, id from public.modulos where id = any (p_modulos);
  if not found then
    insert into public.transcricoes_modulos (transcricao_id, modulo_id)
    select p_transcricao, id from public.modulos where geral;
  end if;
end;
$$;

create or replace function public.criar_transcricao(
  p_titulo text, p_link text, p_tipo text, p_texto text, p_modulos uuid[])
returns uuid language plpgsql set search_path = ''
as $$
declare
  novo uuid;
begin
  insert into public.transcricoes (titulo, link, tipo_fonte, texto)
  values (p_titulo, p_link, p_tipo, p_texto) returning id into novo;
  perform public.definir_modulos(novo, p_modulos);
  return novo;
end;
$$;

create or replace function public.editar_transcricao(
  p_id uuid, p_titulo text, p_link text, p_modulos uuid[])
returns void language plpgsql set search_path = ''
as $$
begin
  update public.transcricoes set titulo = p_titulo, link = p_link where id = p_id;
  if not found then
    raise exception 'Transcrição não encontrada.';
  end if;
  perform public.definir_modulos(p_id, p_modulos);
end;
$$;

create or replace function public.reordenar_modulos(p_ids uuid[])
returns void language sql set search_path = ''
as $$
  update public.modulos m set ordem = n.posicao
  from unnest(p_ids) with ordinality as n (id, posicao)
  where m.id = n.id;
$$;

-- Só o servidor do app pode chamar estas funções.
do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_catalog.pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.proname in (
      'normalizar', 'resumo_modulos', 'conteudo_modulo', 'recorte', 'buscar', 'definir_modulos',
      'criar_transcricao', 'editar_transcricao', 'reordenar_modulos', 'mover_conteudo_para_geral')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;

notify pgrst, 'reload schema';

commit;
