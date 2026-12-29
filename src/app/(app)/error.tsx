"use client";

import { botaoPrincipal } from "@/componentes/estilos";

export default function Erro({ retry }: { retry: () => void }) {
  return (
    <div role="alert">
      <h1 className="text-2xl font-semibold">Não consegui abrir esta tela</h1>
      <p className="mt-2 mb-6 text-suave">
        Confira a internet. Se continuar, a tela de início mostra o motivo.
      </p>
      <button onClick={() => retry()} className={botaoPrincipal}>
        Tentar de novo
      </button>
    </div>
  );
}
