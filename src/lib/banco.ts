import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_SESSAO, sessaoValida, tokenDaExtensaoCorreto } from "./sessao";

function conectar() {
  const url = process.env.SUPABASE_URL;
  const chave = process.env.SUPABASE_SECRET_KEY;
  if (!url || !chave) return null;
  return createClient(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Caminho das telas até o banco: confere o login antes de conectar. */
export async function banco() {
  const sessao = (await cookies()).get(COOKIE_SESSAO)?.value;
  if (!sessaoValida(sessao)) redirect("/entrar");
  return conectar();
}

/** Caminho da extensão até o banco: confere o token antes de conectar. */
export function bancoDaExtensao(pedido: Request) {
  const token = pedido.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  return tokenDaExtensaoCorreto(token) ? { supabase: conectar() } : null;
}
