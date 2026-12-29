import { cookies } from "next/headers";
import { ErroArmazenamento, lerAcesso } from "@/lib/armazenamento";
import { COOKIE_SESSAO } from "@/lib/cookie";
import { sessaoValida } from "@/lib/sessao";

/** Entrega o token à extensão quando o navegador já está conectado ao app. */
export async function GET() {
  try {
    if (!(await sessaoValida((await cookies()).get(COOKIE_SESSAO)?.value))) {
      return Response.json({ erro: "Entre no app neste navegador e tente de novo." }, { status: 401 });
    }
    return Response.json(
      { token: (await lerAcesso())?.token },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (erro) {
    if (erro instanceof ErroArmazenamento) {
      return Response.json({ erro: erro.message }, { status: 502 });
    }
    throw erro;
  }
}
