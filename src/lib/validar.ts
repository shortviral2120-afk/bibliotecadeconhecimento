import { TIPOS_FONTE } from "./tipos";

/** Erro de preenchimento, com uma mensagem que pode ser mostrada na tela. */
export class ErroCampo extends Error {}

const FORMATO_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const idValido = (id: string) => FORMATO_ID.test(id);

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

/** Confere uma transcrição nova e devolve os valores que a função do banco espera. */
export function validarTranscricao(nova: NovaTranscricao) {
  const tipo = limpar(nova.tipo);
  if (!Object.hasOwn(TIPOS_FONTE, tipo)) throw new ErroCampo("Escolha o tipo de fonte.");
  return {
    p_titulo: obrigatorio(nova.titulo, "Escreva um título."),
    p_link: validarLink(nova.link),
    p_tipo: tipo,
    p_texto: obrigatorio(nova.texto, "A transcrição está sem texto."),
    p_modulos: nova.modulos.map(limpar).filter(idValido),
  };
}
