import "server-only";
import { notFound } from "next/navigation";
import { banco, bancoDaExtensao } from "./banco";
import type { Achados, ConteudoModulo, Fonte, Ideia, Modulo, Transcricao } from "./tipos";
import { idValido, type validarTranscricao } from "./validar";

type Falha = { code?: string; message: string };

export class ErroBanco extends Error {}

function explicarFalha(falha: Falha, status: number) {
  if (["PGRST205", "PGRST202", "42P01"].includes(falha.code ?? "")) {
    return "O banco ainda não está pronto. Rode os arquivos da pasta supabase no SQL Editor.";
  }
  if (status === 401 || status === 403) {
    return "O Supabase recusou a chave. Confira se você copiou a chave secreta.";
  }
  return "Não consegui falar com o Supabase. Confira a internet e se o projeto não está pausado.";
}

/** Devolve os dados da consulta ou lança um ErroBanco com uma explicação simples. */
export function conferir<T>(resposta: { data: T; error: Falha | null; status: number }): T {
  if (resposta.error) {
    console.error("Erro no Supabase", resposta.status, resposta.error);
    throw new ErroBanco(explicarFalha(resposta.error, resposta.status));
  }
  return resposta.data;
}

function exigir<T>(supabase: T | null): T {
  if (!supabase) {
    throw new ErroBanco("Faltam o endereço e a chave do Supabase nas configurações.");
  }
  return supabase;
}

export const conexao = async () => exigir(await banco());

export async function listarModulos(): Promise<Modulo[]> {
  return conferir(await (await conexao()).rpc("resumo_modulos"));
}

export async function contarNaoOrganizadas() {
  const resposta = await (await conexao())
    .from("transcricoes")
    .select("id", { count: "exact", head: true })
    .eq("organizada", false);
  conferir(resposta);
  return resposta.count ?? 0;
}

export async function buscar(termo: string): Promise<Achados> {
  return conferir(await (await conexao()).rpc("buscar", { p_termo: termo }));
}

export async function lerModulo(id: string): Promise<ConteudoModulo> {
  if (!idValido(id)) notFound();
  const modulo = conferir(await (await conexao()).rpc("conteudo_modulo", { p_id: id }));
  return modulo ?? notFound();
}

export async function lerTranscricao(id: string): Promise<Transcricao> {
  if (!idValido(id)) notFound();
  const supabase = await conexao();
  const [transcricao, ligacoes] = await Promise.all([
    supabase
      .from("transcricoes")
      .select("id, titulo, link, tipo_fonte, texto, organizada, criada_em")
      .eq("id", id)
      .maybeSingle(),
    supabase.from("transcricoes_modulos").select("modulo_id").eq("transcricao_id", id),
  ]);
  const dados = conferir(transcricao) ?? notFound();
  return { ...dados, modulos: (conferir(ligacoes) ?? []).map((l) => l.modulo_id) };
}

export async function lerIdeia(id: string): Promise<Ideia> {
  if (!idValido(id)) notFound();
  const supabase = await conexao();
  const { transcricao_id, ...ideia } =
    conferir(
      await supabase
        .from("ideias")
        .select(
          "id, titulo, explicacao, trecho_original, modulo_id, transcricao_id, favorita, criada_em",
        )
        .eq("id", id)
        .maybeSingle(),
    ) ?? notFound();

  let fonte: Fonte | null = null;
  if (transcricao_id) {
    fonte = conferir(
      await supabase
        .from("transcricoes")
        .select("id, titulo, link")
        .eq("id", transcricao_id)
        .maybeSingle(),
    );
  }
  return { ...ideia, fonte };
}

/** O que a extensão pode fazer: listar os módulos e enviar transcrições. Null se o token for recusado. */
export function acessoDaExtensao(pedido: Request) {
  const acesso = bancoDaExtensao(pedido);
  if (!acesso) return null;
  return {
    async listarModulos(): Promise<Pick<Modulo, "id" | "nome">[]> {
      const modulos: Modulo[] = conferir(await exigir(acesso.supabase).rpc("resumo_modulos"));
      return modulos.map(({ id, nome }) => ({ id, nome }));
    },
    async criarTranscricao(transcricao: ReturnType<typeof validarTranscricao>): Promise<string> {
      return conferir(await exigir(acesso.supabase).rpc("criar_transcricao", transcricao));
    },
  };
}
