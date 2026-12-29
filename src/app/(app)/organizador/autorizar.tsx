"use client";

import { useActionState } from "react";
import { autorizarOrganizador } from "@/app/acoes";
import { botaoPrincipal } from "@/componentes/estilos";

export function Autorizar({ codigo }: { codigo: string }) {
  const [erro, acao, enviando] = useActionState<string | null, FormData>(
    (_anterior, form) => autorizarOrganizador(form),
    null,
  );
  if (erro === "") return <p className="mt-6 font-medium">Autorizado. Pode fechar esta página.</p>;
  return (
    <form action={acao} className="mt-6">
      <input type="hidden" name="codigo" value={codigo} />
      {erro && (
        <p role="alert" className="mb-4 text-erro">
          {erro}
        </p>
      )}
      <button disabled={enviando} className={botaoPrincipal}>
        {enviando ? "Aguarde..." : "Autorizar"}
      </button>
    </form>
  );
}
