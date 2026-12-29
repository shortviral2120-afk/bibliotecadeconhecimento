import type { Metadata } from "next";
import { apagarPasta, renomearPasta } from "@/app/acoes";
import { botaoApagar, botaoComum, cartao, entrada } from "@/componentes/estilos";
import { Formulario } from "@/componentes/formulario";
import { ListaTranscricoes } from "@/componentes/transcricoes";
import { Voltar } from "@/componentes/voltar";
import { lerPasta } from "@/lib/dados";

export const metadata: Metadata = { title: "Pasta" };

export default async function PaginaPasta({ params }: PageProps<"/modulos/[id]/pastas/[pasta]">) {
  const { id, pasta: idPasta } = await params;
  const { modulo, pasta, transcricoes } = await lerPasta(id, idPasta);

  return (
    <>
      <Voltar href={`/modulos/${modulo.id}`}>{modulo.nome}</Voltar>
      <h1 className="text-2xl font-semibold break-words">{pasta.nome}</h1>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Transcrições ({transcricoes.length})</h2>
        {transcricoes.length === 0 && (
          <p className="mt-3 text-suave">
            Pasta vazia. Escolha esta pasta ao adicionar uma transcrição ou mova uma que já está no
            módulo.
          </p>
        )}
        <ListaTranscricoes
          transcricoes={transcricoes}
          modulo={modulo.id}
          pastas={modulo.pastas}
          atual={pasta.id}
        />
      </section>

      <details className={`${cartao} mt-10`}>
        <summary className="cursor-pointer font-medium">Renomear ou apagar a pasta</summary>
        <Formulario acao={renomearPasta} sucesso="Salvo." className="mt-4 flex flex-wrap gap-2">
          <input type="hidden" name="id" value={pasta.id} />
          <input
            name="nome"
            required
            maxLength={80}
            aria-label="Nome da pasta"
            defaultValue={pasta.nome}
            className={`${entrada} min-w-48 flex-1`}
          />
          <button className={botaoComum}>Salvar</button>
        </Formulario>
        <Formulario
          acao={apagarPasta}
          confirmar={`Apagar a pasta "${pasta.nome}"? As transcrições dela continuam no módulo, sem pasta.`}
          className="mt-4 border-t border-borda pt-4"
        >
          <input type="hidden" name="id" value={pasta.id} />
          <input type="hidden" name="modulo" value={modulo.id} />
          <button className={botaoApagar}>Apagar pasta</button>
        </Formulario>
      </details>
    </>
  );
}
