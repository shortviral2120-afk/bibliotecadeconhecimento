/** Tira acentos e maiúsculas sem mudar o tamanho, para as posições valerem no original. */
export function normalizar(texto: string) {
  const minusculo = texto.toLowerCase();
  const base = minusculo.length === texto.length ? minusculo : texto;
  return base.replace(/[\u00c0-\u017f]/g, (letra) => letra.normalize("NFD")[0]);
}

// A extensão começa cada linha com "28/12/2026, 09:00:00 - 28/12/2026, 09:00:15: ".
const HORA = String.raw`\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4},? \d{1,2}:\d{2}(?::\d{2})?(?:\s?[AP]M)?`;
const HORARIOS = new RegExp(`^${HORA} - ${HORA}: ?`, "gim");

/** Para comparar trechos sem ligar para horários, quebras de linha, acentos e maiúsculas. */
export const paraComparar = (texto: string) =>
  normalizar(texto.replace(HORARIOS, " ").replace(/\s+/g, " ")).trim();

export function posicoes(textoNormalizado: string, termoNormalizado: string) {
  const achadas: number[] = [];
  if (!termoNormalizado) return achadas;
  let i = textoNormalizado.indexOf(termoNormalizado);
  while (i >= 0) {
    achadas.push(i);
    i = textoNormalizado.indexOf(termoNormalizado, i + termoNormalizado.length);
  }
  return achadas;
}

/**
 * Procura um termo em um item. Acha se todas as palavras aparecem no título ou no corpo.
 * Peso 0: frase no título; 1: frase no corpo; 2: palavras separadas.
 */
export function procurar(termo: string, titulo: string, corpo: string) {
  const frase = normalizar(termo).trim().replace(/\s+/g, " ");
  if (!frase) return null;
  const palavras = frase.split(" ");
  const tituloBusca = normalizar(titulo);
  const corpoBusca = normalizar(corpo);
  if (!palavras.every((p) => tituloBusca.includes(p) || corpoBusca.includes(p))) return null;

  const posicaoFrase = corpoBusca.indexOf(frase);
  const posicao = posicaoFrase >= 0 ? posicaoFrase : corpoBusca.indexOf(palavras[0]);
  const inicio = Math.max(0, posicao - 60);
  return {
    peso: tituloBusca.includes(frase) ? 0 : posicaoFrase >= 0 ? 1 : 2,
    trecho: corpo.slice(inicio, inicio + 200),
  };
}
