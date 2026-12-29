// A extensão começa cada linha com "28/12/2026, 09:00:00 - 28/12/2026, 09:00:15: ".
const HORA = String.raw`\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4},? \d{1,2}:\d{2}(?::\d{2})?(?:\s?[AP]M)?`;
const HORARIOS = new RegExp(`^${HORA} - ${HORA}: ?`, "gim");
const TAMANHO_PARAGRAFO = 500;

/**
 * Tira os horários e junta as linhas, que a extensão corta no meio das frases, em parágrafos que
 * terminam em fim de frase. Textos sem horários ficam como estão.
 */
export function textoLimpo(texto: string) {
  const semHorarios = texto.replace(HORARIOS, "");
  if (semHorarios === texto) return texto;
  const paragrafos = [""];
  for (const frase of semHorarios.replace(/\s+/g, " ").trim().split(/(?<=[.!?…]) /)) {
    const atual = paragrafos[paragrafos.length - 1];
    if (atual.length >= TAMANHO_PARAGRAFO) paragrafos.push(frase);
    else paragrafos[paragrafos.length - 1] = atual ? `${atual} ${frase}` : frase;
  }
  return paragrafos.join("\n\n");
}
