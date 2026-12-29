import { connection } from "next/server";
import { loginConfigurado } from "@/lib/sessao";
import { Formulario } from "./formulario";

export default async function Entrar() {
  await connection();

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-12">
      <h1 className="text-2xl font-semibold">Biblioteca de Conhecimento</h1>
      {loginConfigurado() ? (
        <Formulario />
      ) : (
        <p role="alert" className="mt-4 text-erro">
          A senha do app ainda não foi definida. Preencha APP_SENHA com 12 ou mais caracteres.
        </p>
      )}
    </main>
  );
}
