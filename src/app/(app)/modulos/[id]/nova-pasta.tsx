"use client";

import { criarPasta } from "@/app/acoes";
import { botaoComum, entrada } from "@/componentes/estilos";
import { Formulario } from "@/componentes/formulario";

export function NovaPasta({ modulo }: { modulo: string }) {
  return (
    <Formulario
      acao={criarPasta}
      aoConcluir={(formulario) => formulario.reset()}
      className="mt-4 flex max-w-xl flex-wrap gap-2"
    >
      <input type="hidden" name="modulo" value={modulo} />
      <input
        name="nome"
        required
        maxLength={80}
        aria-label="Nome da nova pasta"
        placeholder="Nova pasta, ex.: o nome do curso"
        className={`${entrada} min-w-48 flex-1`}
      />
      <button className={botaoComum}>Criar pasta</button>
    </Formulario>
  );
}
