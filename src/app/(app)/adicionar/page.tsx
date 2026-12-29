import type { Metadata } from "next";
import { listarModulos, listarPastas } from "@/lib/dados";
import { FormularioAdicionar } from "./formulario";

export const metadata: Metadata = { title: "Adicionar" };

export default async function Adicionar() {
  const [modulos, pastas] = await Promise.all([listarModulos(), listarPastas()]);
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold">Adicionar transcrição</h1>
      <FormularioAdicionar
        modulos={modulos.map(({ id, nome }) => ({ id, nome }))}
        pastas={pastas}
      />
    </div>
  );
}
