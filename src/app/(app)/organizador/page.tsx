import type { Metadata } from "next";
import { Autorizar } from "./autorizar";

export const metadata: Metadata = { title: "Autorizar | Biblioteca" };

export default async function Organizador({ searchParams }: PageProps<"/organizador">) {
  const { codigo } = await searchParams;
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-semibold">Autorizar o comando /organizar</h1>
      <p className="mt-3">
        Ele poderá ler suas transcrições, acrescentar ideias e criar módulos. Não poderá apagar
        nem alterar o que já existe.
      </p>
      <p className="mt-3 text-suave">
        Só autorize se você abriu esta página a partir do Claude Code no seu computador.
      </p>
      <Autorizar codigo={typeof codigo === "string" ? codigo : ""} />
    </div>
  );
}
