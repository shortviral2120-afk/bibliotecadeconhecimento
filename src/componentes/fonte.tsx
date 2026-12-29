import Link from "next/link";
import type { Fonte as DadosFonte } from "@/lib/tipos";
import { ligacao } from "./estilos";

export function LinkExterno({ href }: { href: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={ligacao}>
      Abrir original
    </a>
  );
}

export function Fonte({ fonte }: { fonte: DadosFonte | null }) {
  if (!fonte) return <p className="text-sm text-suave">Fonte: transcrição apagada</p>;
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-suave">
      <span className="break-words">
        Fonte:{" "}
        <Link href={`/transcricoes/${fonte.id}`} className={ligacao}>
          {fonte.titulo}
        </Link>
      </span>
      {fonte.link && <LinkExterno href={fonte.link} />}
    </p>
  );
}
