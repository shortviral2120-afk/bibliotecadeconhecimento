import { revalidatePath } from "next/cache";
import { ErroArmazenamento } from "@/lib/armazenamento";
import { acessoDoOrganizador } from "@/lib/dados";
import { ErroCampo, limpar, validarResumo } from "@/lib/validar";

type Acesso = NonNullable<Awaited<ReturnType<typeof acessoDoOrganizador>>>;

const falha = (erro: string, status: number) => Response.json({ erro }, { status });

async function atender(pedido: Request, responder: (acesso: Acesso) => object | Promise<object>) {
  try {
    const acesso = await acessoDoOrganizador(pedido);
    if (!acesso) return falha("O comando ainda não foi autorizado no app.", 401);
    const resposta = await responder(acesso);
    if (resposta instanceof Response) return resposta;
    return Response.json(resposta, { headers: { "Cache-Control": "no-store" } });
  } catch (erro) {
    if (erro instanceof ErroCampo) return falha(erro.message, 400);
    if (erro instanceof ErroArmazenamento) return falha(erro.message, 502);
    console.error("Erro na rota do /organizar", erro);
    return falha("O app teve um erro inesperado. Tente de novo.", 500);
  }
}

export const GET = (pedido: Request) =>
  atender(pedido, async (acesso) => {
    const consulta = new URL(pedido.url).searchParams;
    const id = consulta.get("id");
    if (!id) return acesso.listar();
    const transcricao = await acesso.ler(id);
    if (consulta.get("formato") !== "texto") return transcricao;
    const { titulo, tipo, texto } = transcricao;
    return new Response(`Título: ${titulo}\nTipo: ${tipo}\n\n${texto}\n`, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  });

export const POST = (pedido: Request) =>
  atender(pedido, async (acesso) => {
    const corpo = await pedido.json().catch(() => null);
    if (!corpo || typeof corpo !== "object") throw new ErroCampo("O envio chegou incompleto.");
    await acesso.salvarResumo(
      limpar(corpo.id),
      validarResumo(corpo.resumo),
      corpo.refazer === true,
    );
    revalidatePath("/", "layout");
    return { ok: true };
  });
