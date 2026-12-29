import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import {
  alterarDados,
  apagarTexto,
  gravarTexto,
  lerDados,
  lerTexto,
  type Dados,
} from "./armazenamento";
import { paraComparar, procurar } from "./busca";
import { COOKIE_SESSAO } from "./cookie";
import { iguais, sessaoValida, tokenDaExtensaoCorreto } from "./sessao";
import type { Achado, Achados, ConteudoModulo, Fonte, Ideia, Modulo, Transcricao } from "./tipos";
import { ErroCampo, type IdeiaNova, type ModuloNovo, type TranscricaoValida } from "./validar";

// Toda função exportada daqui confere o login ou o token antes de tocar nos dados.

async function exigirLogin() {
  const sessao = (await cookies()).get(COOKIE_SESSAO)?.value;
  if (!(await sessaoValida(sessao))) redirect("/entrar");
}

/** Uma leitura só por página, mesmo que várias partes da tela precisem dos dados. */
const ler = cache(async () => {
  await exigirLogin();
  return lerDados();
});

async function alterar<T>(mudanca: (dados: Dados) => T) {
  await exigirLogin();
  return alterarDados(mudanca);
}

function achar<T extends { id: string }>(lista: T[], id: string): T {
  const item = lista.find((candidato) => candidato.id === id);
  if (!item) throw new ErroCampo("Não encontrei esse item. Atualize a página.");
  return item;
}

function fonteDe(dados: Dados, id: string | null): Fonte | null {
  const fonte = dados.transcricoes.find((t) => t.id === id);
  return fonte ? { id: fonte.id, titulo: fonte.titulo, link: fonte.link } : null;
}

/** Só módulos que existem; sem nenhum, a transcrição fica no Geral. */
function modulosValidos(dados: Dados, escolhidos: string[]) {
  const validos = dados.modulos.filter((m) => escolhidos.includes(m.id));
  return (validos.length ? validos : dados.modulos.filter((m) => m.geral)).map((m) => m.id);
}

export async function listarModulos(): Promise<Modulo[]> {
  const { modulos, ideias, transcricoes } = await ler();
  return modulos.map((modulo) => ({
    ...modulo,
    ideias: ideias.filter((i) => i.modulo_id === modulo.id).length,
    transcricoes: transcricoes.filter((t) => t.modulos.includes(modulo.id)).length,
  }));
}

export async function contarNaoOrganizadas() {
  return (await ler()).transcricoes.filter((t) => !t.organizada).length;
}

const LEITURAS_JUNTAS = 20;
const MAXIMO_ACHADOS = 50;

export async function buscar(termo: string): Promise<Achados> {
  const { modulos, ideias, transcricoes } = await ler();
  type ComPeso = Achado & { peso: number };
  const ordenar = (achados: ComPeso[]): Achado[] =>
    achados
      .sort((a, b) => a.peso - b.peso)
      .slice(0, MAXIMO_ACHADOS)
      .map(({ id, titulo, detalhe, trecho }) => ({ id, titulo, detalhe, trecho }));

  const nasIdeias: ComPeso[] = ideias.flatMap(({ id, titulo, modulo_id, ...ideia }) => {
    const achado = procurar(termo, titulo, `${ideia.explicacao} ${ideia.trecho_original}`.trim());
    const detalhe = modulos.find((m) => m.id === modulo_id)?.nome ?? "";
    return achado ? [{ id, titulo, detalhe, ...achado }] : [];
  });

  const nasTranscricoes: ComPeso[] = [];
  for (let i = 0; termo.trim() && i < transcricoes.length; i += LEITURAS_JUNTAS) {
    const grupo = transcricoes.slice(i, i + LEITURAS_JUNTAS);
    const textos = await Promise.all(grupo.map(({ id }) => lerTexto(id)));
    grupo.forEach(({ id, titulo, tipo_fonte }, j) => {
      const achado = procurar(termo, titulo, textos[j]);
      if (achado) nasTranscricoes.push({ id, titulo, detalhe: tipo_fonte, ...achado });
    });
  }
  return { ideias: ordenar(nasIdeias), transcricoes: ordenar(nasTranscricoes) };
}

export async function lerModulo(id: string): Promise<ConteudoModulo> {
  const dados = await ler();
  const modulo = dados.modulos.find((m) => m.id === id) ?? notFound();
  return {
    ...modulo,
    ideias: dados.ideias
      .filter((i) => i.modulo_id === id)
      .sort((a, b) => Number(b.favorita) - Number(a.favorita))
      .map((ideia) => ({ ...ideia, fonte: fonteDe(dados, ideia.transcricao_id) })),
    transcricoes: dados.transcricoes.filter((t) => t.modulos.includes(id)),
  };
}

export async function lerTranscricao(id: string): Promise<Transcricao> {
  const transcricao = (await ler()).transcricoes.find((t) => t.id === id) ?? notFound();
  return { ...transcricao, texto: await lerTexto(id) };
}

export async function lerIdeia(id: string): Promise<Ideia> {
  const dados = await ler();
  const ideia = dados.ideias.find((i) => i.id === id) ?? notFound();
  return { ...ideia, fonte: fonteDe(dados, ideia.transcricao_id) };
}

async function guardarTranscricao({ texto, modulos, ...ficha }: TranscricaoValida) {
  const id = randomUUID();
  const criada_em = new Date().toISOString();
  // O texto vai primeiro: a ficha nunca aponta para um texto que não existe.
  await gravarTexto(id, texto);
  await alterarDados((dados) => {
    dados.transcricoes.unshift({
      id,
      ...ficha,
      organizada: false,
      criada_em,
      modulos: modulosValidos(dados, modulos),
    });
  });
  return id;
}

export async function criarTranscricao(transcricao: TranscricaoValida) {
  await exigirLogin();
  return guardarTranscricao(transcricao);
}

export const editarTranscricao = (
  id: string,
  { modulos, ...ficha }: { titulo: string; link: string | null; modulos: string[] },
) =>
  alterar((dados) => {
    Object.assign(achar(dados.transcricoes, id), ficha, {
      modulos: modulosValidos(dados, modulos),
    });
  });

/** As ideias salvas da transcrição continuam guardadas, sem a fonte. */
export async function apagarTranscricao(id: string) {
  await alterar((dados) => {
    achar(dados.transcricoes, id);
    dados.transcricoes = dados.transcricoes.filter((t) => t.id !== id);
    for (const ideia of dados.ideias) {
      if (ideia.transcricao_id === id) ideia.transcricao_id = null;
    }
  });
  // Sem a ficha o texto já não aparece; se sobrar o arquivo, não há erro a mostrar.
  await apagarTexto(id).catch(() => {});
}

type CamposIdeia = Pick<Ideia, "titulo" | "explicacao" | "trecho_original" | "modulo_id">;

export const criarIdeia = (campos: CamposIdeia & { transcricao_id: string }) => {
  const nova = {
    id: randomUUID(),
    ...campos,
    favorita: false,
    criada_em: new Date().toISOString(),
  };
  return alterar((dados) => {
    achar(dados.modulos, campos.modulo_id);
    achar(dados.transcricoes, campos.transcricao_id);
    dados.ideias.unshift(nova);
  });
};

export const editarIdeia = (id: string, campos: CamposIdeia) =>
  alterar((dados) => {
    achar(dados.modulos, campos.modulo_id);
    Object.assign(achar(dados.ideias, id), campos);
  });

export const favoritarIdeia = (id: string, favorita: boolean) =>
  alterar((dados) => {
    achar(dados.ideias, id).favorita = favorita;
  });

export const apagarIdeia = (id: string) =>
  alterar((dados) => {
    dados.ideias = dados.ideias.filter((i) => i.id !== id);
  });

type CamposModulo = Pick<Modulo, "nome" | "descricao">;

function conferirNome(dados: Dados, nome: string, id?: string) {
  if (dados.modulos.some((m) => m.nome === nome && m.id !== id)) {
    throw new ErroCampo("Já existe um módulo com esse nome.");
  }
}

export const criarModulo = (campos: CamposModulo) => {
  const id = randomUUID();
  return alterar((dados) => {
    conferirNome(dados, campos.nome);
    dados.modulos.push({ id, ...campos, geral: false });
  });
};

export const editarModulo = (id: string, campos: CamposModulo) =>
  alterar((dados) => {
    conferirNome(dados, campos.nome, id);
    Object.assign(achar(dados.modulos, id), campos);
  });

export const moverModulo = (id: string, passo: 1 | -1) =>
  alterar(({ modulos }) => {
    const atual = modulos.indexOf(achar(modulos, id));
    const destino = atual + passo;
    if (destino < 0 || destino >= modulos.length) return;
    [modulos[atual], modulos[destino]] = [modulos[destino], modulos[atual]];
  });

/** O conteúdo do módulo apagado vai para o Geral, que não pode ser apagado. */
export const apagarModulo = (id: string) =>
  alterar((dados) => {
    const geral = dados.modulos.find((m) => m.geral);
    if (!geral || achar(dados.modulos, id) === geral) {
      throw new ErroCampo("O módulo Geral não pode ser apagado.");
    }
    dados.modulos = dados.modulos.filter((m) => m.id !== id);
    for (const ideia of dados.ideias) {
      if (ideia.modulo_id === id) ideia.modulo_id = geral.id;
    }
    for (const transcricao of dados.transcricoes) {
      if (!transcricao.modulos.includes(id)) continue;
      transcricao.modulos = [
        ...new Set(transcricao.modulos.map((m) => (m === id ? geral.id : m))),
      ];
    }
  });

/** O que a extensão pode fazer: listar os módulos e enviar transcrições. Null se o token for recusado. */
export async function acessoDaExtensao(pedido: Request) {
  const token = pedido.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!(await tokenDaExtensaoCorreto(token))) return null;
  return {
    listarModulos: async () =>
      (await lerDados()).modulos.map(({ id, nome }) => ({ id, nome })),
    criarTranscricao: guardarTranscricao,
  };
}

export const autorizarOrganizador = (impressao: string) =>
  alterar((dados) => {
    dados.organizador = impressao;
  });

/** Acrescenta as ideias e marca como organizada, tudo de uma vez. Nunca muda ideias existentes. */
async function organizar(id: string, ideias: IdeiaNova[], modulosNovos: ModuloNovo[]) {
  achar((await lerDados()).transcricoes, id);
  const texto = paraComparar(await lerTexto(id));
  for (const { titulo, trecho } of ideias) {
    if (!texto.includes(paraComparar(trecho))) {
      throw new ErroCampo(`O trecho da ideia "${titulo}" não está igual ao da transcrição.`);
    }
  }
  const novas = ideias.map((ideia) => ({ ...ideia, id: randomUUID() }));
  const modulos = modulosNovos.map((modulo) => ({ id: randomUUID(), ...modulo, geral: false }));
  const criada_em = new Date().toISOString();

  await alterarDados((dados) => {
    const transcricao = achar(dados.transcricoes, id);
    if (transcricao.organizada) throw new ErroCampo("Esta transcrição já foi organizada.");
    for (const modulo of modulos) {
      conferirNome(dados, modulo.nome);
      dados.modulos.push(modulo);
    }
    const prontas = novas.map((nova) => {
      const modulo = dados.modulos.find((m) => m.nome === nova.modulo);
      if (!modulo) throw new ErroCampo(`O módulo "${nova.modulo}" não existe.`);
      return {
        id: nova.id,
        titulo: nova.titulo,
        explicacao: nova.explicacao,
        trecho_original: nova.trecho,
        modulo_id: modulo.id,
        transcricao_id: id,
        favorita: false,
        criada_em,
      };
    });
    prontas.forEach((nova, i) => {
      const repetida = [...dados.ideias, ...prontas.slice(0, i)].find(
        (ideia) =>
          (ideia.modulo_id === nova.modulo_id &&
            paraComparar(ideia.titulo) === paraComparar(nova.titulo)) ||
          (ideia.transcricao_id === id &&
            paraComparar(ideia.trecho_original) === paraComparar(nova.trecho_original)),
      );
      if (repetida) {
        throw new ErroCampo(`A ideia "${nova.titulo}" repete "${repetida.titulo}".`);
      }
    });
    dados.ideias.unshift(...prontas);
    transcricao.organizada = true;
  });
}

/** O que o comando /organizar pode fazer. Null se a chave não foi autorizada no app. */
export async function acessoDoOrganizador(pedido: Request) {
  const chave = pedido.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const dados = await lerDados();
  const impressao = createHash("sha256").update(chave).digest("hex");
  if (!chave || !dados.organizador || !iguais(impressao, dados.organizador)) return null;
  const nomeDoModulo = (id: string) => dados.modulos.find((m) => m.id === id)?.nome ?? "";
  return {
    listar: () => ({
      modulos: dados.modulos.map(({ nome, descricao }) => ({ nome, descricao })),
      pendentes: dados.transcricoes
        .filter((t) => !t.organizada)
        .map(({ id, titulo, tipo_fonte, criada_em }) => ({ id, titulo, tipo_fonte, criada_em })),
    }),
    ler: async (id: string) => {
      const { titulo, tipo_fonte, modulos } = achar(dados.transcricoes, id);
      return {
        titulo,
        tipo_fonte,
        modulos: modulos.map(nomeDoModulo),
        texto: await lerTexto(id),
        ideias: dados.ideias.map((ideia) => ({
          titulo: ideia.titulo,
          explicacao: ideia.explicacao,
          modulo: nomeDoModulo(ideia.modulo_id),
          mesma_transcricao: ideia.transcricao_id === id,
        })),
      };
    },
    organizar,
  };
}
