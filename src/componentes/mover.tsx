"use client";

import { moverParaPasta } from "@/app/acoes";
import type { Pasta } from "@/lib/tipos";
import { entrada } from "./estilos";
import { Formulario } from "./formulario";

type Props = {
  transcricao: { id: string; titulo: string };
  modulo: string;
  pastas: Pick<Pasta, "id" | "nome">[];
  atual: string;
};

export function MoverPara({ transcricao, modulo, pastas, atual }: Props) {
  return (
    <Formulario acao={moverParaPasta} className="w-full sm:w-52">
      <input type="hidden" name="id" value={transcricao.id} />
      <input type="hidden" name="modulo" value={modulo} />
      <select
        name="pasta"
        defaultValue={atual}
        aria-label={`Pasta de ${transcricao.titulo}`}
        onChange={(evento) => evento.target.form?.requestSubmit()}
        className={`${entrada} h-11`}
      >
        <option value="">Sem pasta</option>
        {pastas.map(({ id, nome }) => (
          <option key={id} value={id}>
            {nome}
          </option>
        ))}
      </select>
    </Formulario>
  );
}
