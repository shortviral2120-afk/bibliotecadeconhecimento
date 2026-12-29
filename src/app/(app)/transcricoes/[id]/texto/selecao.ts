export const ID_TEXTO = "texto-transcricao";

/** Trecho selecionado dentro do texto da transcrição, ou "". */
export function trechoSelecionado() {
  const selecao = document.getSelection();
  const area = document.getElementById(ID_TEXTO);
  if (!selecao || selecao.isCollapsed || !selecao.rangeCount || !area) return "";
  const { startContainer, endContainer } = selecao.getRangeAt(0);
  if (!area.contains(startContainer) || !area.contains(endContainer)) return "";
  return selecao.toString().replace(/\n{2,}/g, "\n").trim();
}
