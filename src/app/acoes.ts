"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ErroArmazenamento } from "@/lib/armazenamento";
import * as dados from "@/lib/dados";
import { ErroCampo, limpar, obrigatorio, validarLink, validarTipo, validarTranscricao } from "@/lib/validar";

/** Texto do erro para mostrar no formulário, ou "" se deu certo. */
async function tentar(gravar: () => Promise<unknown>) {
  try {
    await gravar();
  } catch (erro) {
    if (erro instanceof ErroCampo || erro instanceof ErroArmazenamento) return erro.message;
    throw erro;
  }
  revalidatePath("/", "layout");
  return "";
}

const id = (form: FormData) => limpar(form.get("id"));
const titulo = (form: FormData) => obrigatorio(form.get("titulo"), "Escreva um título.");

export async function criarTranscricao(form: FormData) {
  let nova = "";
  const erro = await tentar(async () => {
    nova = await dados.criarTranscricao(
      validarTranscricao({
        titulo: form.get("titulo"),
        link: form.get("link"),
        tipo: form.get("tipo"),
        tipoOutro: form.get("tipo_outro"),
        texto: form.get("texto"),
        modulos: form.getAll("modulos"),
      }),
    );
  });
  if (erro) return erro;
  redirect(`/transcricoes/${nova}`);
}

export async function editarTranscricao(form: FormData) {
  return tentar(async () =>
    dados.editarTranscricao(id(form), {
      titulo: titulo(form),
      link: validarLink(form.get("link")),
      ...validarTipo(form.get("tipo"), form.get("tipo_outro")),
      modulos: form.getAll("modulos").map(limpar),
    }),
  );
}

export async function apagarTranscricao(form: FormData) {
  const erro = await tentar(() => dados.apagarTranscricao(id(form)));
  if (erro) return erro;
  redirect("/");
}

export async function pedirResumo(form: FormData) {
  return tentar(() => dados.pedirResumo(id(form)));
}

export async function ligarAutomatico(form: FormData) {
  return tentar(async () => {
    const tarefa = limpar(form.get("tarefa"));
    const token = limpar(form.get("token"));
    if (!/^trig_\w+$/.test(tarefa)) throw new ErroCampo("Este link está incompleto.");
    if (!/^[\w.-]{20,500}$/.test(token)) throw new ErroCampo("O código não parece completo.");
    await dados.ligarAutomatico({ tarefa, token });
  });
}

export async function salvarIdeia(form: FormData) {
  return tentar(async () =>
    dados.criarIdeia({
      titulo: titulo(form),
      explicacao: limpar(form.get("explicacao")),
      trecho_original: obrigatorio(form.get("trecho"), "Selecione um trecho do texto."),
      modulo_id: limpar(form.get("modulo")),
      transcricao_id: limpar(form.get("transcricao")),
    }),
  );
}

export async function editarIdeia(form: FormData) {
  return tentar(async () =>
    dados.editarIdeia(id(form), {
      titulo: titulo(form),
      explicacao: limpar(form.get("explicacao")),
      trecho_original: limpar(form.get("trecho")),
      modulo_id: limpar(form.get("modulo")),
    }),
  );
}

export async function favoritarIdeia(form: FormData) {
  return tentar(() => dados.favoritarIdeia(id(form), form.get("favorita") === "sim"));
}

export async function apagarIdeia(form: FormData) {
  const erro = await tentar(() => dados.apagarIdeia(id(form)));
  if (erro) return erro;
  redirect(`/modulos/${encodeURIComponent(limpar(form.get("modulo")))}`);
}

const camposModulo = (form: FormData) => ({
  nome: obrigatorio(form.get("nome"), "Escreva o nome do módulo."),
  descricao: limpar(form.get("descricao")),
});

export async function criarModulo(form: FormData) {
  return tentar(async () => dados.criarModulo(camposModulo(form)));
}

export async function editarModulo(form: FormData) {
  return tentar(async () => dados.editarModulo(id(form), camposModulo(form)));
}

export async function moverModulo(form: FormData) {
  return tentar(() => dados.moverModulo(id(form), form.get("direcao") === "subir" ? -1 : 1));
}

export async function apagarModulo(form: FormData) {
  return tentar(() => dados.apagarModulo(id(form)));
}

export async function autorizarOrganizador(form: FormData) {
  return tentar(async () => {
    const codigo = limpar(form.get("codigo"));
    if (!/^[0-9a-f]{64}$/.test(codigo)) throw new ErroCampo("Este link está incompleto.");
    await dados.autorizarOrganizador(codigo);
  });
}
