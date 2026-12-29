import { TIPOS_FONTE, type TipoFonte } from "./tipos";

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

export type NovaTranscricao = Record<"titulo" | "link" | "tipo" | "texto", unknown> & {
  modulos: unknown[];
};

export type TranscricaoValida = {
  titulo: string;
  link: string | null;
  tipo_fonte: TipoFonte;
  texto: string;
  modulos: string[];
};

/** Confere uma transcrição nova antes de guardar. */
export function validarTranscricao(nova: NovaTranscricao): TranscricaoValida {
  const tipo = limpar(nova.tipo);
  if (!Object.hasOwn(TIPOS_FONTE, tipo)) throw new ErroCampo("Escolha o tipo de fonte.");
  return {
    titulo: obrigatorio(nova.titulo, "Escreva um título."),
    link: validarLink(nova.link),
    tipo_fonte: tipo as TipoFonte,
    texto: obrigatorio(nova.texto, "A transcrição está sem texto."),
    modulos: nova.modulos.map(limpar),
  };
}

export type IdeiaNova = Record<"titulo" | "explicacao" | "trecho" | "modulo", string>;
export type ModuloNovo = Record<"nome" | "descricao", string>;

const lista = (valor: unknown): Record<string, unknown>[] => {
  if (!Array.isArray(valor) || valor.some((item) => !item || typeof item !== "object")) {
    throw new ErroCampo("O envio chegou incompleto.");
  }
  return valor;
};

/** Confere o que o comando /organizar quer guardar. */
export function validarOrganizacao(corpo: Record<string, unknown>) {
  return {
    id: obrigatorio(corpo.id, "Faltou dizer qual transcrição."),
    ideias: lista(corpo.ideias).map((ideia): IdeiaNova => {
      const titulo = obrigatorio(ideia.titulo, "Há uma ideia sem título.");
      return {
        titulo,
        explicacao: obrigatorio(ideia.explicacao, `A ideia "${titulo}" está sem explicação.`),
        trecho: obrigatorio(ideia.trecho, `A ideia "${titulo}" está sem trecho original.`),
        modulo: obrigatorio(ideia.modulo, `A ideia "${titulo}" está sem módulo.`),
      };
    }),
    modulosNovos: lista(corpo.modulos_novos ?? []).map((modulo): ModuloNovo => ({
      nome: obrigatorio(modulo.nome, "Há um módulo novo sem nome."),
      descricao: limpar(modulo.descricao),
    })),
  };
}
