"use client";

import { Patrick_Hand } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import type { Resumo } from "@/lib/tipos";

const letra = Patrick_Hand({ weight: "400", subsets: ["latin"] });
const CORES = ["#1f5fbf", "#c2410c", "#15803d", "#9333ea", "#b45309", "#be185d", "#0f766e"];
const CENTRO = "centro";

type Ramo = Resumo["mapa"]["ramos"][number] & { no: string; cor: string };
type Linha = { d: string; cor: string; grossa: boolean };

/** Metade dos ramos de cada lado, contando o tamanho deles. */
function dividir(ramos: Ramo[]) {
  const peso = (lista: Ramo[]) => lista.reduce((soma, ramo) => soma + ramo.itens.length + 1, 0);
  const sobra = (corte: number) => Math.abs(peso(ramos.slice(0, corte)) - peso(ramos) / 2);
  let corte = 1;
  while (corte < ramos.length && sobra(corte + 1) < sobra(corte)) corte++;
  return [ramos.slice(0, corte), ramos.slice(corte)];
}

/** Liga cada caixa à de onde ela sai: curvas para os lados ou, na tela estreita, para baixo. */
function tracar(area: HTMLElement): Linha[] {
  const origem = area.getBoundingClientRect();
  const larga = window.matchMedia("(min-width: 64rem)").matches;
  return [...area.querySelectorAll<HTMLElement>("[data-pai]")].flatMap((no) => {
    const { pai: nomePai, cor = "", lado } = no.dataset;
    const pai = area.querySelector(`[data-no="${nomePai}"]`)?.getBoundingClientRect();
    if (!pai) return [];
    const filho = no.getBoundingClientRect();
    const yFilho = filho.top + filho.height / 2 - origem.top;
    const grossa = nomePai === CENTRO;
    let d: string;
    if (larga) {
      const direita = lado === "direita";
      const x1 = (direita ? pai.right : pai.left) - origem.left;
      const x2 = (direita ? filho.left : filho.right) - origem.left;
      const y1 = pai.top + pai.height / 2 - origem.top;
      const meio = (x1 + x2) / 2;
      d = `M${x1} ${y1} C${meio} ${y1} ${meio} ${yFilho} ${x2} ${yFilho}`;
    } else {
      const x = pai.left + 14 - origem.left;
      const y = pai.bottom - origem.top;
      d = `M${x} ${y} V${yFilho - 10} Q${x} ${yFilho} ${x + 10} ${yFilho} H${filho.left - origem.left}`;
    }
    // Na tela estreita os ramos dividem o mesmo tronco, então ele tem a cor do centro.
    return [{ d, cor: grossa && !larga ? "var(--texto)" : cor, grossa }];
  });
}

function Lado({ ramos, lado }: { ramos: Ramo[]; lado: "direita" | "esquerda" }) {
  const direita = lado === "direita";
  return (
    <ul
      className={`flex flex-col gap-7 pl-8 lg:flex-1 lg:justify-around lg:gap-9 lg:pl-0 ${direita ? "lg:order-3" : "lg:order-1"}`}
    >
      {ramos.map(({ no, cor, titulo, itens }) => (
        <li
          key={no}
          className={`flex flex-col gap-3 lg:items-center lg:gap-8 ${direita ? "lg:flex-row" : "lg:flex-row-reverse"}`}
        >
          <h3
            data-no={no}
            data-pai={CENTRO}
            data-cor={cor}
            data-lado={lado}
            style={{ borderColor: cor, backgroundColor: `color-mix(in srgb, ${cor} 12%, white)` }}
            className="self-start rounded-2xl border-2 px-3 py-1.5 text-xl leading-tight break-words lg:w-36 lg:shrink-0 lg:self-center lg:text-center"
          >
            {titulo}
          </h3>
          <ul className="flex min-w-0 flex-col gap-2.5 pl-8 lg:flex-1 lg:pl-0">
            {itens.map((item, i) => (
              <li
                key={i}
                data-pai={no}
                data-cor={cor}
                data-lado={lado}
                className={`px-2 text-lg leading-snug break-words ${direita ? "" : "lg:text-right"}`}
              >
                {item}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

export function Mapa({ mapa }: { mapa: Resumo["mapa"] }) {
  const area = useRef<HTMLDivElement>(null);
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const ramos = mapa.ramos.map((ramo, i) => ({
    ...ramo,
    no: `ramo-${i}`,
    cor: CORES[i % CORES.length],
  }));
  const [primeiros, ultimos] = dividir(ramos);

  useEffect(() => {
    const elemento = area.current;
    if (!elemento) return;
    let ativo = true;
    const desenhar = () => ativo && setLinhas(tracar(elemento));
    const observador = new ResizeObserver(desenhar);
    observador.observe(elemento);
    // A letra pode chegar depois e mudar o tamanho das caixas.
    document.fonts.ready.then(desenhar);
    return () => {
      ativo = false;
      observador.disconnect();
    };
  }, [mapa]);

  return (
    <div className="mt-4 rounded-xl border border-borda bg-superficie p-4 sm:p-7 lg:px-5">
      <div
        ref={area}
        className={`${letra.className} relative flex flex-col gap-7 lg:flex-row lg:items-stretch lg:gap-10`}
      >
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
          {linhas.map(({ d, cor, grossa }, i) => (
            <path
              key={i}
              d={d}
              fill="none"
              stroke={cor}
              strokeWidth={grossa ? 3.5 : 1.75}
              strokeLinecap="round"
            />
          ))}
        </svg>
        <p
          data-no={CENTRO}
          className="relative self-start rounded-3xl bg-texto px-4 py-3 text-2xl leading-tight break-words text-white lg:order-2 lg:w-40 lg:shrink-0 lg:self-center lg:text-center"
        >
          {mapa.centro}
        </p>
        <Lado ramos={primeiros} lado="direita" />
        <Lado ramos={ultimos} lado="esquerda" />
      </div>
    </div>
  );
}
