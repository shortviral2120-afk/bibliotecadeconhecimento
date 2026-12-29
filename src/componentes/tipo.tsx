"use client";

import { useState } from "react";
import { TIPOS_FONTE, type TipoFonte } from "@/lib/tipos";
import { entrada } from "./estilos";

/** Ao escolher "Outro", abre um campo para dizer do que se trata. */
export function CampoTipo({ valor = "podcast", outro }: { valor?: TipoFonte; outro?: string }) {
  const [tipo, setTipo] = useState<string>(valor);
  return (
    <>
      <label className="block">
        <span className="mb-1 block font-medium">Tipo de fonte</span>
        <select
          name="tipo"
          value={tipo}
          onChange={(evento) => setTipo(evento.target.value)}
          className={`${entrada} h-12`}
        >
          {Object.entries(TIPOS_FONTE).map(([opcao, nome]) => (
            <option key={opcao} value={opcao}>
              {nome}
            </option>
          ))}
        </select>
      </label>
      {tipo === "outro" && (
        <label className="block">
          <span className="mb-1 block font-medium">Do que se trata?</span>
          <input
            name="tipo_outro"
            maxLength={60}
            defaultValue={outro}
            placeholder="Ex.: Livro, Aula ao vivo, Entrevista"
            className={entrada}
          />
        </label>
      )}
    </>
  );
}
