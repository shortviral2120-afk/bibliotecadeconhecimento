/** Tira acentos e maiúsculas sem mudar o tamanho, para as posições valerem no original. */
export function normalizar(texto: string) {
  return Array.from({ length: texto.length }, (_, i) => {
    const simples = texto[i].normalize("NFD")[0].toLowerCase();
    return simples.length === 1 ? simples : texto[i];
  }).join("");
}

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
