import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESSAO, sessaoValida } from "@/lib/sessao";

export function proxy(request: NextRequest) {
  if (sessaoValida(request.cookies.get(COOKIE_SESSAO)?.value)) return NextResponse.next();
  return NextResponse.redirect(new URL("/entrar", request.url));
}

export const config = {
  // Fora do login: tela de senha, arquivos do Next, ícones e a rota da extensão, que exige token.
  matcher:
    "/((?!entrar$|api/extensao$|_next/static/|manifest\\.webmanifest$|icones/|icon\\.png$|apple-icon\\.png$).*)",
};
