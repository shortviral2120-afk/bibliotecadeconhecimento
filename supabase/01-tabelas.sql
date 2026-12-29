-- Biblioteca de Conhecimento: tabelas, módulos iniciais e segurança.
-- Cole tudo no SQL Editor do Supabase e clique em Run.
-- Pode rodar mais de uma vez: não apaga nem duplica nada.

begin;

create table if not exists public.modulos (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (btrim(nome) <> ''),
  descricao text not null default '',
  ordem integer not null default 0,
  -- Marca o módulo que recebe o conteúdo dos módulos apagados.
  geral boolean not null default false
);
create unique index if not exists modulos_um_geral on public.modulos (geral) where geral;

create table if not exists public.transcricoes (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (btrim(titulo) <> ''),
  link text,
  tipo_fonte text not null default 'outro'
    check (tipo_fonte in ('podcast', 'curso', 'mentoria', 'call', 'video', 'outro')),
  texto text not null,
  organizada boolean not null default false,
  criada_em timestamptz not null default now()
);

create table if not exists public.transcricoes_modulos (
  transcricao_id uuid not null references public.transcricoes (id) on delete cascade,
  modulo_id uuid not null references public.modulos (id) on delete cascade,
  primary key (transcricao_id, modulo_id)
);
create index if not exists transcricoes_modulos_modulo on public.transcricoes_modulos (modulo_id);

create table if not exists public.ideias (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (btrim(titulo) <> ''),
  explicacao text not null default '',
  trecho_original text not null default '',
  modulo_id uuid not null references public.modulos (id),
  -- Se a transcrição for apagada, a ideia continua guardada.
  transcricao_id uuid references public.transcricoes (id) on delete set null,
  favorita boolean not null default false,
  criada_em timestamptz not null default now()
);
create index if not exists ideias_modulo on public.ideias (modulo_id);
create index if not exists ideias_transcricao on public.ideias (transcricao_id);

-- Ao apagar um módulo, o conteúdo dele vai para o Geral. O Geral não pode ser apagado.
create or replace function public.mover_conteudo_para_geral()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  id_geral uuid;
begin
  if old.geral then
    raise exception 'O módulo Geral não pode ser apagado.';
  end if;

  select id into strict id_geral from public.modulos where geral;

  update public.ideias set modulo_id = id_geral where modulo_id = old.id;

  insert into public.transcricoes_modulos (transcricao_id, modulo_id)
  select transcricao_id, id_geral from public.transcricoes_modulos where modulo_id = old.id
  on conflict do nothing;

  return old;
end;
$$;

create or replace trigger ao_apagar_modulo
before delete on public.modulos
for each row execute function public.mover_conteudo_para_geral();

-- Segurança: RLS ligado e nenhuma política, então só o servidor do app acessa.
alter table public.modulos enable row level security;
alter table public.transcricoes enable row level security;
alter table public.transcricoes_modulos enable row level security;
alter table public.ideias enable row level security;

revoke all on public.modulos, public.transcricoes, public.transcricoes_modulos, public.ideias
  from anon, authenticated;
grant usage on schema public to service_role;
grant select, insert, update, delete
  on public.modulos, public.transcricoes, public.transcricoes_modulos, public.ideias
  to service_role;

-- Módulos iniciais: só entram se ainda não existir nenhum.
insert into public.modulos (nome, descricao, ordem, geral)
select * from (values
  ('Tráfego Pago: Meta Ads', 'Campanhas no Facebook e no Instagram', 1, false),
  ('Tráfego Pago: Google Ads', 'Campanhas no Google', 2, false),
  ('Tráfego Pago: YouTube Ads', 'Campanhas no YouTube', 3, false),
  ('Copy de Ads', 'Textos e roteiros de anúncios', 4, false),
  ('Copy de VSL', 'Roteiros de vídeos de vendas', 5, false),
  ('Copy de Mini VSL', 'Roteiros de vídeos de vendas curtos', 6, false),
  ('Copy de Página de Vendas', 'Textos de páginas de vendas', 7, false),
  ('Geral', 'O que não se encaixa nos outros módulos', 8, true)
) as iniciais (nome, descricao, ordem, geral)
where not exists (select 1 from public.modulos);

commit;
