"use client";

import { useActionState } from "react";
import { entrar } from "./acoes";

export function Formulario() {
  const [erro, acao, enviando] = useActionState(entrar, "");

  return (
    <form action={acao} className="mt-8 flex flex-col gap-3">
      <label htmlFor="senha" className="font-medium">
        Senha
      </label>
      <input
        id="senha"
        name="senha"
        type="password"
        autoComplete="current-password"
        required
        autoFocus
        aria-describedby={erro ? "erro" : undefined}
        className="h-12 rounded-lg border border-borda bg-superficie px-4 text-base"
      />
      {erro && (
        <p id="erro" role="alert" className="text-erro">
          {erro}
        </p>
      )}
      <button
        disabled={enviando}
        className="mt-2 h-12 rounded-lg bg-destaque font-medium text-white disabled:opacity-60"
      >
        {enviando ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
