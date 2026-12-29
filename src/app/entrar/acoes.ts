"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_SESSAO, DURACAO_SESSAO, criarSessao, senhaCorreta } from "@/lib/sessao";

export async function entrar(_anterior: string, dados: FormData) {
  if (!senhaCorreta(String(dados.get("senha") ?? ""))) {
    // Atrasa quem tentar adivinhar a senha.
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return "Senha incorreta. Tente de novo.";
  }

  (await cookies()).set(COOKIE_SESSAO, criarSessao(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: DURACAO_SESSAO,
    path: "/",
  });
  redirect("/");
}
