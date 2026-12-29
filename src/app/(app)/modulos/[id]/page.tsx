import type { Metadata } from "next";
import Link from "next/link";
import { botaoComum, cartao } from "@/componentes/estilos";
import { Fonte } from "@/componentes/fonte";
import { ListaTranscricoes } from "@/componentes/transcricoes";
import { Voltar } from "@/componentes/voltar";
import { lerModulo } from "@/lib/dados";
import { NovaPasta } from "./nova-pasta";

export const metadata: Metadata = { title: "Módulo" };

export default async function PaginaModulo({ params }: PageProps<"/modulos/[id]">) {
  const modulo = await lerModulo((await params).id);

  return (
    <>
      <Voltar href="/">Menu principal</Voltar>
      <h1 className="text-2xl font-semibold break-words">{modulo.nome}</h1>
      <p className="mt-1 text-suave">{modulo.descricao}</p>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Pastas ({modulo.pastas.length})</h2>
        {modulo.pastas.length > 0 && (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {modulo.pastas.map((pasta) => (
              <li key={pasta.id}>
                <Link
                  href={`/modulos/${modulo.id}/pastas/${pasta.id}`}
                  className={`${cartao} flex h-full items-start gap-3 hover:border-destaque`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="mt-0.5 size-5 shrink-0 fill-destaque"
                  >
                    <path d="M3 6a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  </svg>
                  <span className="min-w-0">
                    <span className="block font-semibold break-words">{pasta.nome}</span>
                    <span className="mt-1 block text-sm text-suave">
                      {pasta.transcricoes}{" "}
                      {pasta.transcricoes === 1 ? "transcrição" : "transcrições"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <NovaPasta modulo={modulo.id} />
      </section>

      {modulo.transcricoes.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-semibold">
            {modulo.pastas.length > 0 ? "Fora das pastas" : "Transcrições"} (
            {modulo.transcricoes.length})
          </h2>
          <ListaTranscricoes
            transcricoes={modulo.transcricoes}
            modulo={modulo.id}
            pastas={modulo.pastas}
          />
        </section>
      )}

      {modulo.ideias.length > 0 && (
        <section className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Ideias ({modulo.ideias.length})</h2>
            <a href={`/modulos/${modulo.id}/exportar`} download className={botaoComum}>
              Exportar ideias (.md)
            </a>
          </div>
          <ul className="mt-4 flex flex-col gap-4">
            {modulo.ideias.map((ideia) => (
              <li key={ideia.id} className={cartao}>
                <h3 className="font-semibold break-words">
                  <Link href={`/ideias/${ideia.id}`} className="hover:text-destaque hover:underline">
                    {ideia.titulo}
                  </Link>
                  {ideia.favorita && <span className="ml-2 text-sm text-suave">★ Favorita</span>}
                </h3>
                {ideia.explicacao && (
                  <p className="mt-2 leading-relaxed break-words whitespace-pre-line">
                    {ideia.explicacao}
                  </p>
                )}
                {ideia.trecho_original && (
                  <blockquote className="mt-3 line-clamp-6 break-words whitespace-pre-line text-suave">
                    “{ideia.trecho_original}”
                  </blockquote>
                )}
                <div className="mt-3">
                  <Fonte fonte={ideia.fonte} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
