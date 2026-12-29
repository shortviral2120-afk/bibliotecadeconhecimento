"use client";

import { memo, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { botaoComum, entrada } from "@/componentes/estilos";
import { normalizar, posicoes } from "@/lib/busca";
import { ID_TEXTO } from "./selecao";

const SEM_ACHADOS: number[] = [];

const Paragrafo = memo(function Paragrafo({
  texto,
  achados,
  tamanho,
  atual,
}: {
  texto: string;
  achados: number[];
  tamanho: number;
  /** Qual achado deste parágrafo está em foco, ou -1. */
  atual: number;
}) {
  if (achados.length === 0) return <p>{texto}</p>;
  return (
    <p>
      {achados.map((inicio, i) => (
        <span key={inicio}>
          {texto.slice(i === 0 ? 0 : achados[i - 1] + tamanho, inicio)}
          <mark
            data-atual={i === atual || undefined}
            className="rounded-sm bg-achado text-texto data-atual:bg-achado-atual"
          >
            {texto.slice(inicio, inicio + tamanho)}
          </mark>
        </span>
      ))}
      {texto.slice(achados[achados.length - 1] + tamanho)}
    </p>
  );
});

/** A busca só aparece para quem chegou por um resultado da busca geral. */
export function Leitura({ texto, termoInicial }: { texto: string; termoInicial: string }) {
  const [termo, setTermo] = useState(termoInicial);
  const [escolhido, setEscolhido] = useState(0);
  const termoAplicado = useDeferredValue(termo);
  const area = useRef<HTMLDivElement>(null);

  const paragrafos = useMemo(
    () =>
      texto
        .split("\n")
        .filter((linha) => linha.trim())
        .map((linha) => ({ linha, normalizada: normalizar(linha) })),
    [texto],
  );

  const { achados, inicios, total, tamanho } = useMemo(() => {
    const procurado = normalizar(termoAplicado.trim());
    const achados: number[][] = [];
    const inicios: number[] = [];
    let total = 0;
    for (const { normalizada } of paragrafos) {
      const lista = posicoes(normalizada, procurado);
      achados.push(lista.length ? lista : SEM_ACHADOS);
      inicios.push(total);
      total += lista.length;
    }
    return { achados, inicios, total, tamanho: procurado.length };
  }, [paragrafos, termoAplicado]);

  const atual = total ? escolhido % total : -1;

  useEffect(() => {
    if (atual < 0) return;
    area.current?.querySelector("mark[data-atual]")?.scrollIntoView({ block: "center" });
  }, [atual, termoAplicado]);

  return (
    <>
      {termoInicial && (
        <form
          role="search"
          onSubmit={(evento) => {
            evento.preventDefault();
            setEscolhido(atual + 1);
          }}
          className="sticky top-0 z-10 -mx-5 mt-5 flex flex-wrap items-center gap-2 bg-fundo px-5 py-3"
        >
          <input
            type="search"
            value={termo}
            onChange={(evento) => {
              setTermo(evento.target.value);
              setEscolhido(0);
            }}
            aria-label="Buscar neste texto"
            placeholder="Buscar neste texto"
            className={`${entrada} min-w-40 flex-1`}
          />
          {termo.trim() && (
            <>
              <span role="status" className="text-sm tabular-nums">
                {total ? `${atual + 1} de ${total}` : "Nada encontrado"}
              </span>
              <button
                type="button"
                disabled={!total}
                onClick={() => setEscolhido(atual + total - 1)}
                aria-label="Resultado anterior"
                className={botaoComum}
              >
                ↑
              </button>
              <button disabled={!total} aria-label="Próximo resultado" className={botaoComum}>
                ↓
              </button>
            </>
          )}
        </form>
      )}
      <div
        ref={area}
        id={ID_TEXTO}
        className="mt-5 flex flex-col gap-4 text-lg leading-relaxed break-words"
      >
        {paragrafos.map(({ linha }, i) => (
          <Paragrafo
            key={i}
            texto={linha}
            achados={achados[i]}
            tamanho={tamanho}
            atual={atual >= inicios[i] && atual < inicios[i] + achados[i].length ? atual - inicios[i] : -1}
          />
        ))}
      </div>
    </>
  );
}
