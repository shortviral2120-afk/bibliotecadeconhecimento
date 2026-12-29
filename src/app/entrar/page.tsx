import { connection } from "next/server";
import { pendenciasDoLogin } from "@/lib/sessao";
import { Formulario } from "./formulario";

export default async function Entrar() {
  await connection();
  const pendencias = pendenciasDoLogin();

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-12">
      <h1 className="text-2xl font-semibold">Biblioteca de Conhecimento</h1>
      {pendencias.length === 0 ? (
        <Formulario />
      ) : (
        <div role="alert" className="mt-4">
          <p>Falta configurar na Vercel e publicar de novo:</p>
          <ul className="mt-2 list-disc pl-5 text-erro">
            {pendencias.map((pendencia) => (
              <li key={pendencia}>{pendencia}</li>
            ))}
          </ul>
        </div>
      )}
    </main>
  );
}
