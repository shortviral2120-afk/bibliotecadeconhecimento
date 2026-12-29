import { baixar } from "@/lib/baixar";
import { lerTranscricao } from "@/lib/dados";

export async function GET(_pedido: Request, { params }: RouteContext<"/transcricoes/[id]/txt">) {
  const { titulo, texto } = await lerTranscricao((await params).id);
  return baixar(texto, titulo, "txt", "text/plain");
}
