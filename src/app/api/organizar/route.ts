import { revalidatePath } from "next/cache";
import { ErroArmazenamento } from "@/lib/armazenamento";
import { acessoDoOrganizador } from "@/lib/dados";
import { ErroCampo, validarOrganizacao } from "@/lib/validar";

type Acesso = NonNullable<Awaited<ReturnType<typeof acessoDoOrganizador>>>;

const falha = (erro: string, status: number) => Response.json({ erro }, { status });

async function atender(pedido: Request, responder: (acesso: Acesso) => object | Promise<object>) {
  try {
    const acesso = await acessoDoOrganizador(pedido);
    if (!acesso) return falha("O comando ainda não foi autorizado no app.", 401);
    return Response.json(await responder(acesso), { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    if (erro instanceof ErroCampo) return falha(erro.message, 400);
    if (erro instanceof ErroArmazenamento) return falha(erro.message, 502);
    console.error("Erro na rota do /organizar", erro);
    return falha("O app teve um erro inesperado. Tente de novo.", 500);
  }
}

export const GET = (pedido: Request) =>
  atender(pedido, (acesso) => {
    const id = new URL(pedido.url).searchParams.get("id");
    return id ? acesso.ler(id) : acesso.listar();
  });

export const POST = (pedido: Request) =>
  atender(pedido, async (acesso) => {
    const corpo = await pedido.json().catch(() => null);
    if (!corpo || typeof corpo !== "object") throw new ErroCampo("O envio chegou incompleto.");
    const { id, ideias, modulosNovos } = validarOrganizacao(corpo);
    await acesso.organizar(id, ideias, modulosNovos);
    revalidatePath("/", "layout");
    return { ideias: ideias.length };
  });
