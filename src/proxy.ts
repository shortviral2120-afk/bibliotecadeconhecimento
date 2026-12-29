import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESSAO } from "@/lib/cookie";

// Triagem rápida de quem não entrou. Quem confere o login de verdade é lib/dados.ts,
// antes de qualquer leitura ou gravação.
export function proxy(request: NextRequest) {
  if (request.cookies.has(COOKIE_SESSAO)) return NextResponse.next();
  return NextResponse.redirect(new URL("/entrar", request.url));
}

export const config = {
  // Fora do login: tela de senha, arquivos do Next, ícones e as rotas da extensão, que conferem o acesso.
  matcher:
    "/((?!entrar$|api/extensao$|api/extensao/token$|_next/static/|manifest\\.webmanifest$|icones/|icon\\.png$|apple-icon\\.png$).*)",
};
