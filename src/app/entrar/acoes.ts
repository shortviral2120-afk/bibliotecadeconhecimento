"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ErroArmazenamento } from "@/lib/armazenamento";
import { COOKIE_SESSAO, DURACAO_SESSAO } from "@/lib/cookie";
import { criarSessao, definirSenha, senhaCorreta } from "@/lib/sessao";

async function abrirSessao() {
  (await cookies()).set(COOKIE_SESSAO, await criarSessao(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: DURACAO_SESSAO,
    path: "/",
  });
}

async function tentar(acao: () => Promise<string>) {
  let erro: string;
  try {
    erro = await acao();
  } catch (falha) {
    if (falha instanceof ErroArmazenamento) return falha.message;
    throw falha;
  }
  if (erro) return erro;
  redirect("/");
}

export async function entrar(_anterior: string, dados: FormData) {
  return tentar(async () => {
    if (!(await senhaCorreta(String(dados.get("senha") ?? "")))) {
      // Atrasa quem tentar adivinhar a senha.
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return "Senha incorreta. Tente de novo.";
    }
    await abrirSessao();
    return "";
  });
}

export async function criarSenha(_anterior: string, dados: FormData) {
  return tentar(async () => {
    const senha = String(dados.get("senha") ?? "");
    if (senha.length < 12) return "Use 12 ou mais caracteres.";
    if (senha.length > 200) return "Use no máximo 200 caracteres.";
    if (senha !== dados.get("repetida")) return "As duas senhas estão diferentes.";
    if (!(await definirSenha(senha))) return "O app já tem uma senha. Atualize a página.";
    await abrirSessao();
    return "";
  });
}
