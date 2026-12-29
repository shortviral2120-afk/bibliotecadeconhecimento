"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ErroBanco, conexao, conferir, listarModulos } from "@/lib/dados";
import * as validar from "@/lib/validar";
import { ErroCampo, idValido } from "@/lib/validar";

/** Texto do erro para mostrar no formulário, ou "" se deu certo. */
async function tentar(gravar: () => Promise<void>) {
  try {
    await gravar();
  } catch (erro) {
    if (erro instanceof ErroCampo || erro instanceof ErroBanco) return erro.message;
    throw erro;
  }
  revalidatePath("/", "layout");
  return "";
}

const campo = (dados: FormData, nome: string) => validar.limpar(dados.get(nome));

const obrigatorio = (dados: FormData, nome: string, aviso: string) =>
  validar.obrigatorio(dados.get(nome), aviso);

function id(dados: FormData, nome = "id") {
  const valor = campo(dados, nome);
  if (!idValido(valor)) throw new ErroCampo("Não encontrei esse item. Atualize a página.");
  return valor;
}

const modulosMarcados = (dados: FormData) => dados.getAll("modulos").map(String).filter(idValido);

export async function criarTranscricao(dados: FormData) {
  let nova = "";
  const erro = await tentar(async () => {
    const transcricao = validar.validarTranscricao({
      titulo: dados.get("titulo"),
      link: dados.get("link"),
      tipo: dados.get("tipo"),
      texto: dados.get("texto"),
      modulos: dados.getAll("modulos"),
    });
    nova = conferir(await (await conexao()).rpc("criar_transcricao", transcricao));
  });
  if (erro) return erro;
  redirect(`/transcricoes/${nova}`);
}

export async function editarTranscricao(dados: FormData) {
  return tentar(async () => {
    conferir(
      await (await conexao()).rpc("editar_transcricao", {
        p_id: id(dados),
        p_titulo: obrigatorio(dados, "titulo", "Escreva um título."),
        p_link: validar.validarLink(dados.get("link")),
        p_modulos: modulosMarcados(dados),
      }),
    );
  });
}

export async function apagarTranscricao(dados: FormData) {
  const erro = await tentar(async () => {
    conferir(await (await conexao()).from("transcricoes").delete().eq("id", id(dados)));
  });
  if (erro) return erro;
  redirect("/");
}

export async function salvarIdeia(dados: FormData) {
  return tentar(async () => {
    conferir(
      await (await conexao()).from("ideias").insert({
        titulo: obrigatorio(dados, "titulo", "Escreva um título."),
        explicacao: campo(dados, "explicacao"),
        trecho_original: obrigatorio(dados, "trecho", "Selecione um trecho do texto."),
        modulo_id: id(dados, "modulo"),
        transcricao_id: id(dados, "transcricao"),
      }),
    );
  });
}

export async function editarIdeia(dados: FormData) {
  return tentar(async () => {
    conferir(
      await (await conexao())
        .from("ideias")
        .update({
          titulo: obrigatorio(dados, "titulo", "Escreva um título."),
          explicacao: campo(dados, "explicacao"),
          trecho_original: campo(dados, "trecho"),
          modulo_id: id(dados, "modulo"),
        })
        .eq("id", id(dados)),
    );
  });
}

export async function favoritarIdeia(dados: FormData) {
  return tentar(async () => {
    conferir(
      await (await conexao())
        .from("ideias")
        .update({ favorita: campo(dados, "favorita") === "sim" })
        .eq("id", id(dados)),
    );
  });
}

export async function apagarIdeia(dados: FormData) {
  let modulo = "";
  const erro = await tentar(async () => {
    modulo = id(dados, "modulo");
    conferir(await (await conexao()).from("ideias").delete().eq("id", id(dados)));
  });
  if (erro) return erro;
  redirect(`/modulos/${modulo}`);
}

function camposModulo(dados: FormData) {
  return {
    nome: obrigatorio(dados, "nome", "Escreva o nome do módulo."),
    descricao: campo(dados, "descricao"),
  };
}

function conferirNome(resposta: Parameters<typeof conferir>[0]) {
  if (resposta.error?.code === "23505") throw new ErroCampo("Já existe um módulo com esse nome.");
  conferir(resposta);
}

export async function criarModulo(dados: FormData) {
  return tentar(async () => {
    const novo = camposModulo(dados);
    const supabase = await conexao();
    // Renumera antes: módulos apagados deixam buracos na ordem.
    const ids = (await listarModulos()).map((modulo) => modulo.id);
    conferir(await supabase.rpc("reordenar_modulos", { p_ids: ids }));
    conferirNome(await supabase.from("modulos").insert({ ...novo, ordem: ids.length + 1 }));
  });
}

export async function editarModulo(dados: FormData) {
  return tentar(async () => {
    conferirNome(
      await (await conexao()).from("modulos").update(camposModulo(dados)).eq("id", id(dados)),
    );
  });
}

export async function moverModulo(dados: FormData) {
  return tentar(async () => {
    const ids = (await listarModulos()).map((modulo) => modulo.id);
    const atual = ids.indexOf(id(dados));
    const destino = atual + (campo(dados, "direcao") === "subir" ? -1 : 1);
    if (atual < 0 || destino < 0 || destino >= ids.length) return;
    [ids[atual], ids[destino]] = [ids[destino], ids[atual]];
    conferir(await (await conexao()).rpc("reordenar_modulos", { p_ids: ids }));
  });
}

export async function apagarModulo(dados: FormData) {
  return tentar(async () => {
    conferir(
      await (await conexao()).from("modulos").delete().eq("id", id(dados)).eq("geral", false),
    );
  });
}
