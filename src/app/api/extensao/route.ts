import { revalidatePath } from "next/cache";
import { ErroArmazenamento } from "@/lib/armazenamento";
import { acessoDaExtensao } from "@/lib/dados";
import { ErroCampo, validarTranscricao } from "@/lib/validar";

type Acesso = NonNullable<Awaited<ReturnType<typeof acessoDaExtensao>>>;

const falha = (erro: string, status: number) => Response.json({ erro }, { status });

async function atender(pedido: Request, responder: (acesso: Acesso) => Promise<object>) {
  try {
    const acesso = await acessoDaExtensao(pedido);
    if (!acesso) return falha("Token recusado. Abra as opções da extensão e conecte de novo.", 401);
    return Response.json(await responder(acesso), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    if (erro instanceof ErroCampo) return falha(erro.message, 400);
    if (erro instanceof ErroArmazenamento) return falha(erro.message, 502);
    console.error("Erro na rota da extensão", erro);
    return falha("O app teve um erro inesperado. Tente de novo.", 500);
  }
}

export const GET = (pedido: Request) =>
  atender(pedido, async (acesso) => ({ modulos: await acesso.listarModulos() }));

export const POST = (pedido: Request) =>
  atender(pedido, async (acesso) => {
    const corpo = await pedido.json().catch(() => null);
    if (!corpo || typeof corpo !== "object") throw new ErroCampo("O envio chegou incompleto.");
    const { titulo, link, tipo, texto, modulos } = corpo;
    const id = await acesso.criarTranscricao(
      validarTranscricao({
        titulo,
        link,
        tipo,
        texto,
        modulos: Array.isArray(modulos) ? modulos : [],
      }),
    );
    revalidatePath("/", "layout");
    return { id };
  });
