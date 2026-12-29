import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import { cache } from "react";
import {
  alterarDados,
  apagarResumo,
  apagarTexto,
  gravarAutomatico,
  gravarResumo,
  gravarTexto,
  lerAutomatico,
  lerDados,
  lerResumo,
  lerTexto,
  type Automatico,
  type Dados,
} from "./armazenamento";
import { acionar } from "./automatico";
import { normalizar, procurar } from "./busca";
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
  type Pasta,
  type Resumo,
  type Transcricao,
} from "./tipos";
import { ErroCampo, type EscolhaPasta, type TranscricaoValida } from "./validar";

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

const pastaComNome = (dados: Dados, modulo: string, nome: string) =>
  dados.pastas?.find((p) => p.modulo_id === modulo && normalizar(p.nome) === normalizar(nome));

function novaPasta(dados: Dados, modulo_id: string, nome: string) {
  const pasta = { id: randomUUID(), nome, modulo_id };
  (dados.pastas ??= []).push(pasta);
  return pasta;
}

/** Põe a transcrição nas pastas escolhidas, criando as novas. Ignora módulos em que ela não está. */
function guardarNasPastas(
  dados: Dados,
  ficha: Dados["transcricoes"][number],
  escolhas: EscolhaPasta[],
) {
  ficha.pastas = ficha.modulos.flatMap((modulo) => {
    const escolha = escolhas.find((e) => e.modulo === modulo);
    if (!escolha) return [];
    const pasta = escolha.nova
      ? (pastaComNome(dados, modulo, escolha.nova) ?? novaPasta(dados, modulo, escolha.nova))
      : dados.pastas?.find((p) => p.id === escolha.id && p.modulo_id === modulo);
    return pasta ? [pasta.id] : [];
  });
}

export const listarPastas = async (): Promise<Pasta[]> => (await ler()).pastas ?? [];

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
  const pastas = (dados.pastas ?? []).filter((p) => p.modulo_id === id);
  const transcricoes = dados.transcricoes.filter((t) => t.modulos.includes(id));
  return {
    ...modulo,
    ideias: dados.ideias
      .filter((i) => i.modulo_id === id)
      .sort((a, b) => Number(b.favorita) - Number(a.favorita))
      .map((ideia) => ({ ...ideia, fonte: fonteDe(dados, ideia.transcricao_id) })),
    pastas: pastas.map((pasta) => ({
      ...pasta,
      transcricoes: transcricoes.filter((t) => t.pastas?.includes(pasta.id)).length,
    })),
    transcricoes: transcricoes.filter((t) => !pastas.some((p) => t.pastas?.includes(p.id))),
  };
}

export async function lerPasta(idModulo: string, id: string) {
  const dados = await ler();
  const pasta =
    dados.pastas?.find((p) => p.id === id && p.modulo_id === idModulo) ?? notFound();
  return {
    pasta,
    modulo: await lerModulo(idModulo),
    transcricoes: dados.transcricoes.filter((t) => t.pastas?.includes(id)),
  };
}

const lerFicha = async (id: string) =>
  (await ler()).transcricoes.find((t) => t.id === id) ?? notFound();

export async function lerTranscricao(id: string): Promise<Transcricao & { texto: string }> {
  return { ...(await lerFicha(id)), texto: await lerTexto(id) };
}

/** Depois disso, um pedido sem resposta deixa de ser considerado em andamento. */
const ESPERA_PEDIDO = 60 * 60_000;

type Pedido = Dados["transcricoes"][number]["pedido"];

const emAndamento = (pedido: Pedido) =>
  !!pedido && !pedido.falha && Date.now() - Date.parse(pedido.em) < ESPERA_PEDIDO;

/** O resumo é null enquanto não foi feito. */
export async function lerTranscricaoResumida(
  id: string,
): Promise<Transcricao & { resumo: Resumo | null; fazendo: boolean; falha?: string }> {
  const { pedido, ...ficha } = await lerFicha(id);
  return {
    ...ficha,
    resumo: ficha.resumo ? await lerResumo(ficha.resumo) : null,
    fazendo: emAndamento(pedido),
    falha: pedido?.falha,
  };
}

export async function lerIdeia(id: string): Promise<Ideia> {
  const dados = await ler();
  const ideia = dados.ideias.find((i) => i.id === id) ?? notFound();
  return { ...ideia, fonte: fonteDe(dados, ideia.transcricao_id) };
}

const impressaoDigital = (chave: string) => createHash("sha256").update(chave).digest("hex");

function novoPedido() {
  const codigo = randomBytes(32).toString("hex");
  return { codigo, pedido: { codigo: impressaoDigital(codigo), em: new Date().toISOString() } };
}

/** Pede o resumo ao Claude e, se não der, anota o motivo para a tela mostrar. */
async function acionarResumo(automatico: Automatico, id: string, codigo: string) {
  const falha = await acionar(automatico, id, codigo);
  if (!falha) return;
  await alterarDados((dados) => {
    const pedido = dados.transcricoes.find((t) => t.id === id)?.pedido;
    if (pedido?.codigo === impressaoDigital(codigo)) pedido.falha = falha;
  });
}

async function guardarTranscricao({ texto, modulos, pastas, ...ficha }: TranscricaoValida) {
  const id = randomUUID();
  const criada_em = new Date().toISOString();
  // O texto vai primeiro: a ficha nunca aponta para um texto que não existe.
  // Sem conseguir ler a ligação com o Claude, a transcrição é guardada do mesmo jeito.
  const [automatico] = await Promise.all([lerAutomatico().catch(() => null), gravarTexto(id, texto)]);
  const { codigo, pedido } = novoPedido();
  await alterarDados((dados) => {
    const nova = {
      id,
      ...ficha,
      criada_em,
      modulos: modulosValidos(dados, modulos),
      ...(automatico && { pedido }),
    };
    guardarNasPastas(dados, nova, pastas);
    dados.transcricoes.unshift(nova);
  });
  if (automatico) after(() => acionarResumo(automatico, id, codigo));
  return id;
}

export async function criarTranscricao(transcricao: TranscricaoValida) {
  await exigirLogin();
  return guardarTranscricao(transcricao);
}

export async function ligarAutomatico(automatico: Automatico) {
  await exigirLogin();
  await gravarAutomatico(automatico);
}

/** Para quando o pedido automático falhou ou a transcrição é de antes dele. */
export async function pedirResumo(id: string) {
  await exigirLogin();
  const automatico = await lerAutomatico();
  if (!automatico) {
    throw new ErroCampo("O resumo automático não está ligado. Use /organizar no Claude Code.");
  }
  const { codigo, pedido } = novoPedido();
  await alterarDados((dados) => {
    const ficha = achar(dados.transcricoes, id);
    if (ficha.resumo) throw new ErroCampo("O resumo já está pronto. Atualize a página.");
    if (emAndamento(ficha.pedido)) throw new ErroCampo("O resumo já está sendo feito.");
    ficha.pedido = pedido;
  });
  await acionarResumo(automatico, id, codigo);
}

export const editarTranscricao = (
  id: string,
  { modulos, pastas, ...campos }: Omit<TranscricaoValida, "texto">,
) =>
  alterar((dados) => {
    const ficha = achar(dados.transcricoes, id);
    Object.assign(ficha, campos, { modulos: modulosValidos(dados, modulos) });
    guardarNasPastas(dados, ficha, pastas);
  });

export const criarPasta = (modulo: string, nome: string) =>
  alterar((dados) => {
    achar(dados.modulos, modulo);
    conferirPasta(dados, modulo, nome);
    novaPasta(dados, modulo, nome);
  });

function conferirPasta(dados: Dados, modulo: string, nome: string, id?: string) {
  const igual = pastaComNome(dados, modulo, nome);
  if (igual && igual.id !== id) throw new ErroCampo("Já existe uma pasta com esse nome aqui.");
}

export const renomearPasta = (id: string, nome: string) =>
  alterar((dados) => {
    const pasta = achar(dados.pastas ?? [], id);
    conferirPasta(dados, pasta.modulo_id, nome, id);
    pasta.nome = nome;
  });

/** As transcrições continuam no módulo, fora de pastas. */
export const apagarPasta = (id: string) =>
  alterar((dados) => {
    dados.pastas = dados.pastas?.filter((p) => p.id !== id);
    for (const ficha of dados.transcricoes) ficha.pastas = ficha.pastas?.filter((p) => p !== id);
  });

/** Troca a pasta da transcrição em um módulo; sem pasta, ela fica solta nele. */
export const moverParaPasta = (id: string, modulo: string, pasta: string) =>
  alterar((dados) => {
    const ficha = achar(dados.transcricoes, id);
    const doModulo = (dados.pastas ?? []).filter((p) => p.modulo_id === modulo);
    const outras = (ficha.pastas ?? []).filter((p) => !doModulo.some((d) => d.id === p));
    if (pasta) outras.push(achar(doModulo, pasta).id);
    ficha.pastas = outras;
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

/** O conteúdo do módulo apagado, com as pastas, vai para o Geral, que não pode ser apagado. */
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
    for (const pasta of dados.pastas?.filter((p) => p.modulo_id === id) ?? []) {
      const igual = pastaComNome(dados, geral.id, pasta.nome);
      pasta.modulo_id = geral.id;
      if (!igual) continue;
      dados.pastas = dados.pastas?.filter((p) => p !== pasta);
      for (const ficha of dados.transcricoes) {
        ficha.pastas = ficha.pastas?.map((p) => (p === pasta.id ? igual.id : p));
      }
    }
    for (const transcricao of dados.transcricoes) {
      if (!transcricao.modulos.includes(id)) continue;
      // Se ela já estava no Geral, vale só uma das pastas.
      const [primeira, ...sobra] = (transcricao.pastas ?? []).filter((p) =>
        dados.pastas?.some((d) => d.id === p && d.modulo_id === geral.id),
      );
      transcricao.pastas = transcricao.pastas?.filter(
        (p, i, todas) => p === primeira ? todas.indexOf(p) === i : !sobra.includes(p),
      );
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
      delete ficha.pedido;
      return anterior;
    });
  } catch (erro) {
    await apagarResumo(novo).catch(() => {});
    throw erro;
  }
  if (antigo) await apagarResumo(antigo).catch(() => {});
}

const VALIDADE_CODIGO = 6 * 60 * 60_000;

/**
 * O que o comando /organizar pode fazer. O código de um pedido automático só alcança a transcrição
 * dele. Null se a chave não vale.
 */
export async function acessoDoOrganizador(pedido: Request) {
  const chave = pedido.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  const dados = await lerDados();
  if (!chave) return null;
  const impressao = impressaoDigital(chave);
  const total = !!dados.organizador && iguais(impressao, dados.organizador);
  const alcance = total
    ? dados.transcricoes
    : dados.transcricoes.filter(
        ({ pedido }) =>
          pedido &&
          iguais(impressao, pedido.codigo) &&
          Date.now() - Date.parse(pedido.em) < VALIDADE_CODIGO,
      );
  if (!total && alcance.length === 0) return null;
  const resumida = ({ id, titulo, criada_em }: Dados["transcricoes"][number]) => ({
    id,
    titulo,
    criada_em,
  });
  return {
    listar: () => ({
      sem_resumo: alcance.filter((t) => !t.resumo).map(resumida),
      com_resumo: alcance.filter((t) => t.resumo).map(resumida),
    }),
    ler: async (id: string) => {
      const ficha = achar(alcance, id);
      return { titulo: ficha.titulo, tipo: nomeDoTipo(ficha), texto: await lerTexto(id) };
    },
    salvarResumo: (id: string, resumo: Resumo, refazer: boolean) => {
      achar(alcance, id);
      return salvarResumo(id, resumo, refazer && total);
    },
  };
}
