"use client";

import { useState } from "react";
import type { Modulo, Pasta } from "@/lib/tipos";
import { entrada } from "./estilos";

const NOVA = "nova";

function EscolherPasta({
  modulo,
  pastas,
  inicial = "",
}: {
  modulo: Pick<Modulo, "id" | "nome">;
  pastas: Pasta[];
  inicial?: string;
}) {
  const [pasta, setPasta] = useState(inicial);
  return (
    <div className="flex flex-col gap-2">
      <label className="block">
        <span className="mb-1 block font-medium">Pasta em {modulo.nome}</span>
        <select
          name={`pasta:${modulo.id}`}
          value={pasta}
          onChange={(evento) => setPasta(evento.target.value)}
          className={`${entrada} h-12`}
        >
          <option value="">Sem pasta</option>
          {pastas.map(({ id, nome }) => (
            <option key={id} value={id}>
              {nome}
            </option>
          ))}
          <option value={NOVA}>+ Nova pasta</option>
        </select>
      </label>
      {pasta === NOVA && (
        <input
          name={`pasta-nova:${modulo.id}`}
          required
          maxLength={80}
          aria-label={`Nome da nova pasta em ${modulo.nome}`}
          placeholder="Nome da pasta, ex.: o nome do curso"
          className={entrada}
        />
      )}
    </div>
  );
}

/** Módulos da transcrição e, em cada um marcado, a pasta em que ela fica. */
export function EscolherModulos({
  modulos,
  pastas,
  marcados = [],
  pastasMarcadas = [],
}: {
  modulos: Pick<Modulo, "id" | "nome">[];
  pastas: Pasta[];
  marcados?: string[];
  pastasMarcadas?: string[];
}) {
  const [escolhidos, setEscolhidos] = useState(marcados);
  return (
    <>
      <fieldset>
        <legend className="mb-1 font-medium">Módulos</legend>
        <div className="grid gap-x-4 sm:grid-cols-2">
          {modulos.map(({ id, nome }) => (
            <label key={id} className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                name="modulos"
                value={id}
                checked={escolhidos.includes(id)}
                onChange={(evento) =>
                  setEscolhidos(
                    evento.target.checked
                      ? [...escolhidos, id]
                      : escolhidos.filter((escolhido) => escolhido !== id),
                  )
                }
                className="size-5 shrink-0 accent-destaque"
              />
              {nome}
            </label>
          ))}
        </div>
      </fieldset>
      {modulos
        .filter(({ id }) => escolhidos.includes(id))
        .map((modulo) => {
          const dele = pastas.filter((pasta) => pasta.modulo_id === modulo.id);
          return (
            <EscolherPasta
              key={modulo.id}
              modulo={modulo}
              pastas={dele}
              inicial={dele.find(({ id }) => pastasMarcadas.includes(id))?.id}
            />
          );
        })}
    </>
  );
}
