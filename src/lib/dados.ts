import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import {
  alterarDados,
  apagarResumo,
  apagarTexto,
  gravarResumo,
  gravarTexto,
  lerDados,
  lerResumo,
  lerTexto,
  type Dados,
} from "./armazenamento";
import { procurar } from "./busca";
import { COOKIE_SESSAO } from "./cookie";
import { iguais, sessaoValida, tokenDaExtensaoCorreto } from "./sessao";
import {
  nomeDoTipo,
  textoDoResumo,
  type Achado,
  type Achados,
  type ConteudoModulo,
  type Fonte,
  type Ideia,
  type Modulo,
  type Resumo,
  type Transcricao,
} from "./tipos";
import { ErroCampo, type TranscricaoValida } from "./validar";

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

const LEITURAS_JUNTAS = 20;
const MAXIMO_ACHADOS = 50;

export async function buscar(termo: string): Promise<Achados> {
  const { modulos, ideias, transcricoes } = await ler();
  type ComPeso = Achado & { peso: number };
  const ordenar = (achados: ComPeso[]): Achado[] =>
    achados
      .sort((a, b) => a.peso - b.peso)
      .slice(0, MAXIMO_ACHADOS)
      .map(({ id, titulo, detalhe, trecho, noResumo }) => ({ id, titulo, detalhe, trecho, noResumo }));

  const nasIdeias: ComPeso[] = ideias.flatMap(({ id, titulo, modulo_id, ...ideia }) => {
    const achado = procurar(termo, titulo, `${ideia.explicacao} ${ideia.trecho_original}`.trim());
    const detalhe = modulos.find((m) => m.id === modulo_id)?.nome ?? "";
    return achado ? [{ id, titulo, detalhe, ...achado }] : [];
  });

  const nasTranscricoes: ComPeso[] = [];
  for (let i = 0; termo.trim() && i < transcricoes.length; i += LEITURAS_JUNTAS) {
    const grupo = transcricoes.slice(i, i + LEITURAS_JUNTAS);
    const achados = await Promise.all(
      grupo.map(async (ficha) => {
        const noTexto = procurar(termo, ficha.titulo, await lerTexto(ficha.id));
        if (noTexto || !ficha.resumo) return noTexto;
        const resumo = textoDoResumo(await lerResumo(ficha.resumo));
        const achado = procurar(termo, ficha.titulo, resumo);
        return achado && { ...achado, noResumo: true };
      }),
    );
    grupo.forEach((ficha, j) => {
      const { id, titulo } = ficha;
      const achado = achados[j];
      if (achado) nasTranscricoes.push({ id, titulo, detalhe: nomeDoTipo(ficha), ...achado });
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

const lerFicha = async (id: string) =>
  (await ler()).transcricoes.find((t) => t.id === id) ?? notFound();

export async function lerTranscricao(id: string): Promise<Transcricao & { texto: string }> {
  return { ...(await lerFicha(id)), texto: await lerTexto(id) };
}

/** O resumo é null enquanto o /organizar não passou por ela. */
export async function lerTranscricaoResumida(
  id: string,
): Promise<Transcricao & { resumo: Resumo | null }> {
  const ficha = await lerFicha(id);
  return { ...ficha, resumo: ficha.resumo ? await lerResumo(ficha.resumo) : null };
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
  { modulos, ...ficha }: Omit<TranscricaoValida, "texto">,
) =>
  alterar((dados) => {
    Object.assign(achar(dados.transcricoes, id), ficha, {
      modulos: modulosValidos(dados, modulos),
    });
  });

/** As ideias salvas da transcrição continuam guardadas, sem a fonte. */
export async function apagarTranscricao(id: string) {
  const resumo = await alterar((dados) => {
    const { resumo } = achar(dados.transcricoes, id);
    dados.transcricoes = dados.transcricoes.filter((t) => t.id !== id);
    for (const ideia of dados.ideias) {
      if (ideia.transcricao_id === id) ideia.transcricao_id = null;
    }
    return resumo;
  });
  // Sem a ficha nada mais aparece; se sobrar algum arquivo, não há erro a mostrar.
  await Promise.allSettled([apagarTexto(id), resumo && apagarResumo(resumo)]);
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

/** Guarda o resumo de uma transcrição. Só troca um que já existe quando isso é pedido. */
async function salvarResumo(id: string, resumo: Resumo, refazer: boolean) {
  const conferir = (dados: Dados) => {
    const ficha = achar(dados.transcricoes, id);
    if (ficha.resumo && !refazer) throw new ErroCampo("Esta transcrição já tem resumo.");
    return ficha;
  };
  conferir(await lerDados());
  const novo = randomUUID();
  await gravarResumo(novo, resumo);
  let antigo: string | undefined;
  try {
    antigo = await alterarDados((dados) => {
      const ficha = conferir(dados);
      const anterior = ficha.resumo;
      ficha.resumo = novo;
      return anterior;
    });
  } catch (erro) {
    await apagarResumo(novo).catch(() => {});
    throw erro;
  }
  if (antigo) await apagarResumo(antigo).catch(() => {});
}

/** O que o comando /organizar pode fazer. Null se a chave não foi autorizada no app. */
export async function acessoDoOrganizador(pedido: Request) {
  const chave = pedido.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const dados = await lerDados();
  const impressao = createHash("sha256").update(chave).digest("hex");
  if (!chave || !dados.organizador || !iguais(impressao, dados.organizador)) return null;
  const resumida = ({ id, titulo, criada_em }: Dados["transcricoes"][number]) => ({
    id,
    titulo,
    criada_em,
  });
  return {
    listar: () => ({
      sem_resumo: dados.transcricoes.filter((t) => !t.resumo).map(resumida),
      com_resumo: dados.transcricoes.filter((t) => t.resumo).map(resumida),
    }),
    ler: async (id: string) => {
      const ficha = achar(dados.transcricoes, id);
      return { titulo: ficha.titulo, tipo: nomeDoTipo(ficha), texto: await lerTexto(id) };
    },
    salvarResumo,
  };
}
