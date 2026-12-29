import "server-only";
import {
  BlobNotFoundError,
  BlobPreconditionFailedError,
  BlobStoreSuspendedError,
  del,
  get,
  put,
} from "@vercel/blob";
import { textoLimpo } from "./texto";
import type { Pasta, Resumo, TipoFonte } from "./tipos";

// Tudo fica no armazenamento de arquivos (Blob) do próprio projeto na Vercel:
// dados.json guarda módulos, ideias e a ficha das transcrições; cada texto e resumo tem um arquivo.
const ARQUIVO_DADOS = "dados.json";
const arquivoTexto = (id: string) => `transcricoes/${id}.txt`;
const arquivoResumo = (id: string) => `resumos/${id}.json`;

export type Dados = {
  /** Na ordem em que aparecem no app. */
  modulos: { id: string; nome: string; descricao: string; geral: boolean }[];
  /** Na ordem em que foram criadas. */
  pastas?: Pasta[];
  /** Da mais nova para a mais antiga. */
  transcricoes: {
    id: string;
    titulo: string;
    link: string | null;
    tipo_fonte: TipoFonte;
    /** O nome que a pessoa deu quando escolheu "Outro". */
    tipo_outro?: string;
    /** Id do arquivo com o resumo e o mapa mental, quando já foi feito. */
    resumo?: string;
    /** Pedido de resumo ao Claude: impressão digital do código, quando foi feito e o que falhou. */
    pedido?: { codigo: string; em: string; falha?: string };
    criada_em: string;
    modulos: string[];
    /** No máximo uma por módulo. */
    pastas?: string[];
  }[];
  /** Da mais nova para a mais antiga. */
  ideias: {
    id: string;
    titulo: string;
    explicacao: string;
    trecho_original: string;
    modulo_id: string;
    transcricao_id: string | null;
    favorita: boolean;
    criada_em: string;
  }[];
  /** Impressão digital da chave do comando /organizar, quando autorizado. */
  organizador?: string;
};

/** Falha do armazenamento, com uma explicação que pode ser mostrada na tela. */
export class ErroArmazenamento extends Error {}

async function tentar<T>(acao: () => Promise<T>): Promise<T> {
  if (!process.env.BLOB_STORE_ID && !process.env.BLOB_READ_WRITE_TOKEN) {
    throw new ErroArmazenamento(
      "Falta criar o armazenamento do app: na Vercel, abra Storage e crie um Blob privado.",
    );
  }
  try {
    return await acao();
  } catch (erro) {
    if (erro instanceof BlobPreconditionFailedError) throw erro;
    console.error("Erro no armazenamento", erro);
    throw new ErroArmazenamento(
      erro instanceof BlobStoreSuspendedError
        ? "O armazenamento da Vercel está suspenso. Veja o aviso na aba Storage do projeto."
        : "Não consegui acessar o armazenamento da Vercel. Tente de novo em instantes.",
    );
  }
}

// Os ids são fixos porque a lista só é gravada na primeira alteração.
const MODULOS_INICIAIS = [
  ["Tráfego Pago: Meta Ads", "Campanhas no Facebook e no Instagram"],
  ["Tráfego Pago: Google Ads", "Campanhas no Google"],
  ["Tráfego Pago: YouTube Ads", "Campanhas no YouTube"],
  ["Copy de Ads", "Textos e roteiros de anúncios"],
  ["Copy de VSL", "Roteiros de vídeos de vendas"],
  ["Copy de Mini VSL", "Roteiros de vídeos de vendas curtos"],
  ["Copy de Página de Vendas", "Textos de páginas de vendas"],
  ["Geral", "O que não se encaixa nos outros módulos"],
].map(([nome, descricao], i) => ({
  id: `00000000-0000-4000-8000-00000000000${i + 1}`,
  nome,
  descricao,
  geral: nome === "Geral",
}));

async function lerComVersao(): Promise<{ dados: Dados; versao: string | null }> {
  // Sem cache, para nunca mostrar nem alterar dados antigos.
  const arquivo = await get(ARQUIVO_DADOS, {
    access: "private",
    useCache: false,
    // Uma resposta comprimida muda a etiqueta de versão que a gravação confere.
    headers: { "accept-encoding": "identity" },
  });
  if (!arquivo) {
    return {
      dados: { modulos: structuredClone(MODULOS_INICIAIS), transcricoes: [], ideias: [] },
      versao: null,
    };
  }
  const dados = await new Response(arquivo.stream).json();
  const versao = arquivo.blob.etag.replace(/^W\//, "");
  if (!versao) throw new Error("O armazenamento não informou a versão dos dados");
  return { dados, versao };
}

export const lerDados = async () => (await tentar(lerComVersao)).dados;

/**
 * Lê, altera e grava. Se outro aparelho gravou no meio do caminho, refaz com os dados novos,
 * por isso `alterar` pode rodar mais de uma vez.
 */
export async function alterarDados<T>(alterar: (dados: Dados) => T): Promise<T> {
  for (let tentativa = 1; ; tentativa++) {
    const { dados, versao } = await tentar(lerComVersao);
    const resultado = alterar(dados);
    try {
      await tentar(() =>
        put(ARQUIVO_DADOS, JSON.stringify(dados), {
          access: "private",
          contentType: "application/json",
          cacheControlMaxAge: 60,
          // Na primeira gravação, falha se o arquivo já existir em vez de sobrescrever.
          ...(versao ? { allowOverwrite: true, ifMatch: versao } : { allowOverwrite: false }),
        }),
      );
      return resultado;
    } catch (erro) {
      if (!(erro instanceof BlobPreconditionFailedError)) throw erro;
      if (tentativa === 5) {
        throw new ErroArmazenamento("Outro aparelho está gravando agora. Tente de novo.");
      }
      await new Promise((resolve) => setTimeout(resolve, 100 * tentativa));
    }
  }
}

// Os textos nunca mudam, então podem ficar na memória. O limite evita estourar a do servidor.
const LIMITE_MEMORIA = 60_000_000;
const memoria = new Map<string, string>();
let ocupado = 0;

function lembrar(id: string, texto: string) {
  if (memoria.has(id) || texto.length > LIMITE_MEMORIA) return;
  memoria.set(id, texto);
  ocupado += texto.length;
  for (const [antigo, conteudo] of memoria) {
    if (ocupado <= LIMITE_MEMORIA) break;
    memoria.delete(antigo);
    ocupado -= conteudo.length;
  }
}

/** O texto já sem os horários que a extensão põe em cada linha. O arquivo guarda o original. */
export async function lerTexto(id: string) {
  const guardado = memoria.get(id);
  if (guardado !== undefined) return guardado;
  const texto = await tentar(async () => {
    const arquivo = await get(arquivoTexto(id), { access: "private" });
    if (!arquivo?.stream) throw new BlobNotFoundError();
    return textoLimpo(await new Response(arquivo.stream).text());
  });
  lembrar(id, texto);
  return texto;
}

export async function gravarTexto(id: string, texto: string) {
  await tentar(() =>
    put(arquivoTexto(id), texto, {
      access: "private",
      contentType: "text/plain; charset=utf-8",
      allowOverwrite: false,
    }),
  );
  lembrar(id, textoLimpo(texto));
}

export async function apagarTexto(id: string) {
  const texto = memoria.get(id);
  if (texto !== undefined) {
    memoria.delete(id);
    ocupado -= texto.length;
  }
  await tentar(() => del(arquivoTexto(id)));
}

// Um resumo refeito ganha outro id, então o que está na memória nunca fica velho.
const resumos = new Map<string, Resumo>();

export async function lerResumo(id: string): Promise<Resumo> {
  const guardado = resumos.get(id);
  if (guardado) return guardado;
  const resumo: Resumo = await tentar(async () => {
    const arquivo = await get(arquivoResumo(id), { access: "private" });
    if (!arquivo?.stream) throw new BlobNotFoundError();
    return new Response(arquivo.stream).json();
  });
  resumos.set(id, resumo);
  return resumo;
}

export const gravarResumo = (id: string, resumo: Resumo) =>
  tentar(() =>
    put(arquivoResumo(id), JSON.stringify(resumo), {
      access: "private",
      contentType: "application/json",
      allowOverwrite: false,
    }),
  );

export const apagarResumo = (id: string) => tentar(() => del(arquivoResumo(id)));

/** Como acionar a tarefa do Claude que faz os resumos. O token só dá para isso. */
export type Automatico = { tarefa: string; token: string };

const ARQUIVO_AUTOMATICO = "automatico.json";

export const lerAutomatico = (): Promise<Automatico | null> =>
  tentar(async () => {
    const arquivo = await get(ARQUIVO_AUTOMATICO, { access: "private", useCache: false });
    return arquivo ? new Response(arquivo.stream).json() : null;
  });

export const gravarAutomatico = (automatico: Automatico) =>
  tentar(() =>
    put(ARQUIVO_AUTOMATICO, JSON.stringify(automatico), {
      access: "private",
      contentType: "application/json",
      allowOverwrite: true,
    }),
  );

/** Criado pelo app no primeiro uso. A senha fica embaralhada, sem como ler a original. */
export type Acesso = { sal: string; senha: string; segredo: string; token: string };

const ARQUIVO_ACESSO = "acesso.json";
// Não muda depois de criado, então uma leitura por servidor basta.
let acessoLembrado: Acesso | null = null;

export async function lerAcesso(): Promise<Acesso | null> {
  acessoLembrado ??= await tentar(async () => {
    const arquivo = await get(ARQUIVO_ACESSO, { access: "private", useCache: false });
    return arquivo ? new Response(arquivo.stream).json() : null;
  });
  return acessoLembrado;
}

/** Falso se já existia: nunca troca a senha de quem chegou primeiro. */
export async function criarAcesso(acesso: Acesso) {
  if (await lerAcesso()) return false;
  await tentar(() =>
    put(ARQUIVO_ACESSO, JSON.stringify(acesso), {
      access: "private",
      contentType: "application/json",
      allowOverwrite: false,
    }),
  );
  acessoLembrado = acesso;
  return true;
}
