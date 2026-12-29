import type { Metadata } from "next";
import { listarModulos } from "@/lib/dados";
import { FormularioAdicionar } from "./formulario";

export const metadata: Metadata = { title: "Adicionar" };

export default async function Adicionar() {
  const modulos = await listarModulos();
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold">Adicionar transcrição</h1>
      <FormularioAdicionar modulos={modulos.map(({ id, nome }) => ({ id, nome }))} />
    </div>
  );
}
