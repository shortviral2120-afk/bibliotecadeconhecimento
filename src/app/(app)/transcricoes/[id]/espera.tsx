"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const INTERVALO = 30_000;
const MAXIMO = 40;

/** Confere de tempos em tempos se o resumo ficou pronto, só com a página à vista. */
export function Espera() {
  const router = useRouter();
  useEffect(() => {
    let vezes = 0;
    const relogio = setInterval(() => {
      if (document.hidden) return;
      if (++vezes > MAXIMO) clearInterval(relogio);
      else router.refresh();
    }, INTERVALO);
    const aoVoltar = () => {
      if (!document.hidden) router.refresh();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      clearInterval(relogio);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [router]);
  return null;
}
