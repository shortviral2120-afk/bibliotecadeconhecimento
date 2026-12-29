"use client";

import { useState } from "react";
import { botaoPrincipal } from "@/componentes/estilos";

export function Copiar({ texto }: { texto: string }) {
  const [aviso, setAviso] = useState("");

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso("Copiado!");
    } catch {
      setAviso("Não consegui copiar. Selecione o texto e copie.");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={copiar} className={botaoPrincipal}>
        Copiar texto
      </button>
      <span role="status" className="text-suave">
        {aviso}
      </span>
    </div>
  );
}
