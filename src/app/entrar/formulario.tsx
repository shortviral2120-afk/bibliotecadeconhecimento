"use client";

import { useActionState } from "react";
import { botaoPrincipal, entrada } from "@/componentes/estilos";
import { criarSenha, entrar } from "./acoes";

function CampoSenha({ nome, rotulo, nova }: { nome: string; rotulo: string; nova: boolean }) {
  return (
    <label className="block">
      <span className="mb-1 block font-medium">{rotulo}</span>
      <input
        name={nome}
        type="password"
        autoComplete={nova ? "new-password" : "current-password"}
        required
        minLength={nova ? 12 : undefined}
        className={entrada}
      />
    </label>
  );
}

export function FormularioSenha({ primeiroUso }: { primeiroUso: boolean }) {
  const [erro, acao, enviando] = useActionState(primeiroUso ? criarSenha : entrar, "");

  return (
    <form action={acao} className="mt-6 flex flex-col gap-4">
      {primeiroUso && (
        <p className="text-suave">
          Crie a senha do seu app, com 12 ou mais caracteres. Guarde bem: ela não pode ser
          recuperada.
        </p>
      )}
      <CampoSenha nome="senha" rotulo="Senha" nova={primeiroUso} />
      {primeiroUso && <CampoSenha nome="repetida" rotulo="Repita a senha" nova />}
      {erro && (
        <p role="alert" className="text-erro">
          {erro}
        </p>
      )}
      <button disabled={enviando} className={botaoPrincipal}>
        {enviando ? "Aguarde..." : primeiroUso ? "Criar senha e entrar" : "Entrar"}
      </button>
    </form>
  );
}
