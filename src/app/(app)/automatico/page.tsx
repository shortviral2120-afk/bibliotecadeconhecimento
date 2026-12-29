import type { Metadata } from "next";
import { ligarAutomatico } from "@/app/acoes";
import { botaoPrincipal, entrada } from "@/componentes/estilos";
import { Formulario } from "@/componentes/formulario";

export const metadata: Metadata = { title: "Resumo automático" };

export default async function Automatico({ searchParams }: PageProps<"/automatico">) {
  const { tarefa } = await searchParams;
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-semibold">Ligar o resumo automático</h1>
      <p className="mt-3 leading-relaxed">
        Cole aqui o código gerado na sua tarefa do Claude. Depois disso, toda transcrição enviada
        ganha o resumo e o mapa mental sozinha.
      </p>
      <Formulario
        acao={ligarAutomatico}
        sucesso="Ligado. Pode fechar esta página."
        className="mt-6 flex flex-col gap-4"
      >
        <input type="hidden" name="tarefa" value={typeof tarefa === "string" ? tarefa : ""} />
        <label className="block">
          <span className="mb-1 block font-medium">Código</span>
          {/* Não é do tipo senha para o navegador não trocar a senha salva do app. */}
          <input
            name="token"
            required
            autoComplete="off"
            spellCheck={false}
            className={`${entrada} [-webkit-text-security:disc]`}
          />
        </label>
        <button className={botaoPrincipal}>Ligar</button>
      </Formulario>
    </div>
  );
}
