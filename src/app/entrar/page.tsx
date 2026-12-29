import { connection } from "next/server";
import { ErroArmazenamento, lerAcesso } from "@/lib/armazenamento";
import { FormularioSenha } from "./formulario";

async function situacao() {
  try {
    return { primeiroUso: (await lerAcesso()) === null };
  } catch (erro) {
    if (erro instanceof ErroArmazenamento) return { falha: erro.message };
    throw erro;
  }
}

export default async function Entrar() {
  await connection();
  const estado = await situacao();

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-12">
      <h1 className="text-2xl font-semibold">Biblioteca de Conhecimento</h1>
      {"falha" in estado ? (
        <p role="alert" className="mt-4 text-erro">
          {estado.falha}
        </p>
      ) : (
        <FormularioSenha primeiroUso={estado.primeiroUso} />
      )}
    </main>
  );
}
