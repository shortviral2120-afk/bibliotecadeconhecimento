import { TIPOS_FONTE, type Resumo, type TipoFonte } from "./tipos";

/** Erro de preenchimento, com uma mensagem que pode ser mostrada na tela. */
export class ErroCampo extends Error {}

export const limpar = (valor: unknown) =>
  (typeof valor === "string" ? valor : "").replace(/\r\n?/g, "\n").normalize("NFC").trim();

export function obrigatorio(valor: unknown, aviso: string) {
  const limpo = limpar(valor);
  if (!limpo) throw new ErroCampo(aviso);
  return limpo;
}

export function validarLink(valor: unknown) {
  const limpo = limpar(valor);
  if (!limpo) return null;
  const completo = /^[a-z][a-z0-9+.-]*:/i.test(limpo) ? limpo : `https://${limpo}`;
  if (!URL.canParse(completo) || !/^https?:$/.test(new URL(completo).protocol)) {
    throw new ErroCampo("O link precisa ser um endereço de site, como https://exemplo.com.");
  }
  return completo;
}

export function validarTipo(tipo: unknown, outro: unknown) {
  const tipo_fonte = limpar(tipo);
  if (!Object.hasOwn(TIPOS_FONTE, tipo_fonte)) throw new ErroCampo("Escolha o tipo de fonte.");
  const tipo_outro = tipo_fonte === "outro" ? limpar(outro).replace(/\s+/g, " ").slice(0, 60) : "";
  return {
    tipo_fonte: tipo_fonte as TipoFonte,
    // Sem valor, o campo não é gravado.
    tipo_outro: tipo_outro || undefined,
  };
}

/** Em qual pasta de um módulo a transcrição fica: uma que existe ou uma nova, pelo nome. */
export type EscolhaPasta = { modulo: string; id: string; nova: string };

export const nomePasta = (valor: unknown) =>
  obrigatorio(valor, "Escreva o nome da pasta.").replace(/\s+/g, " ").slice(0, 80);

export type NovaTranscricao = Record<"titulo" | "link" | "tipo" | "texto", unknown> & {
  tipoOutro?: unknown;
  modulos: unknown[];
  pastas?: EscolhaPasta[];
};

export type TranscricaoValida = {
  titulo: string;
  link: string | null;
  tipo_fonte: TipoFonte;
  tipo_outro?: string;
  texto: string;
  modulos: string[];
  pastas: EscolhaPasta[];
};

/** Confere uma transcrição nova antes de guardar. */
export function validarTranscricao(nova: NovaTranscricao): TranscricaoValida {
  return {
    titulo: obrigatorio(nova.titulo, "Escreva um título."),
    link: validarLink(nova.link),
    ...validarTipo(nova.tipo, nova.tipoOutro),
    texto: obrigatorio(nova.texto, "A transcrição está sem texto."),
    modulos: nova.modulos.map(limpar),
    pastas: nova.pastas ?? [],
  };
}

const INCOMPLETO = "O resumo chegou incompleto.";

function lista<T>(valor: unknown, ler: (item: unknown) => T, minimo = 0): T[] {
  if (!Array.isArray(valor) || valor.length < minimo) throw new ErroCampo(INCOMPLETO);
  return valor.map(ler);
}

function objeto(valor: unknown) {
  if (!valor || typeof valor !== "object") throw new ErroCampo(INCOMPLETO);
  return valor as Record<string, unknown>;
}

const frase = (valor: unknown) => obrigatorio(valor, INCOMPLETO);

/** Confere o resumo que o comando /organizar quer guardar. */
export function validarResumo(valor: unknown): Resumo {
  const { visao_geral, pontos_principais, secoes, mapa } = objeto(valor);
  const { centro, ramos } = objeto(mapa);
  return {
    visao_geral: obrigatorio(visao_geral, "Falta a visão geral do resumo."),
    pontos_principais: lista(pontos_principais, frase),
    secoes: lista(
      secoes,
      (item) => {
        const secao = objeto(item);
        return {
          titulo: obrigatorio(secao.titulo, "Há uma parte do resumo sem título."),
          texto: obrigatorio(secao.texto, "Há uma parte do resumo sem texto."),
          pontos: lista(secao.pontos ?? [], frase),
        };
      },
      1,
    ),
    mapa: {
      centro: obrigatorio(centro, "Falta o centro do mapa mental."),
      ramos: lista(
        ramos,
        (item) => {
          const ramo = objeto(item);
          return {
            titulo: obrigatorio(ramo.titulo, "Há um ramo do mapa mental sem título."),
            itens: lista(ramo.itens, frase),
          };
        },
        1,
      ),
    },
  };
}
