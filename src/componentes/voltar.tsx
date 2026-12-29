import Link from "next/link";
import { botaoComum } from "./estilos";

export function Voltar({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className={`${botaoComum} mb-5 max-w-full gap-2`}>
      <span aria-hidden="true">←</span>
      <span className="truncate">{children}</span>
    </Link>
  );
}
