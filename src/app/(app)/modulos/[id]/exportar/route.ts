import { baixar } from "@/lib/baixar";
import { lerModulo } from "@/lib/dados";
import type { IdeiaDoModulo } from "@/lib/tipos";

const umaLinha = (texto: string) => texto.replace(/\s+/g, " ").trim();

function ideiaEmMarkdown(ideia: IdeiaDoModulo) {
  const partes = [`## ${umaLinha(ideia.titulo)}`];
  if (ideia.favorita) partes.push("★ Favorita");
  if (ideia.explicacao) partes.push(ideia.explicacao);
  if (ideia.trecho_original) {
    partes.push(`Trecho original:\n\n${ideia.trecho_original.replace(/^/gm, "> ")}`);
  }
  if (ideia.fonte) {
    const link = ideia.fonte.link ? ` (${ideia.fonte.link})` : "";
    partes.push(`Fonte: ${umaLinha(ideia.fonte.titulo)}${link}`);
  }
  return partes.join("\n\n");
}

export async function GET(_pedido: Request, { params }: RouteContext<"/modulos/[id]/exportar">) {
  const modulo = await lerModulo((await params).id);
  const cabecalho = [`# ${umaLinha(modulo.nome)}`, modulo.descricao].filter(Boolean);
  const texto = [...cabecalho, ...modulo.ideias.map(ideiaEmMarkdown)].join("\n\n") + "\n";
  return baixar(texto, modulo.nome, "md", "text/markdown");
}
