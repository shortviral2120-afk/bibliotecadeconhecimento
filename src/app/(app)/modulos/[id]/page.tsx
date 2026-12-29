import type { Metadata } from "next";
import Link from "next/link";
import { botaoComum, cartao, ligacao } from "@/componentes/estilos";
import { Fonte, LinkExterno } from "@/componentes/fonte";
import { Voltar } from "@/componentes/voltar";
import { dataCurta } from "@/lib/data";
import { lerModulo } from "@/lib/dados";
import { nomeDoTipo } from "@/lib/tipos";

export const metadata: Metadata = { title: "Módulo" };

export default async function PaginaModulo({ params }: PageProps<"/modulos/[id]">) {
  const modulo = await lerModulo((await params).id);

  return (
    <>
      <Voltar href="/">Menu principal</Voltar>
      <h1 className="text-2xl font-semibold break-words">{modulo.nome}</h1>
      <p className="mt-1 text-suave">{modulo.descricao}</p>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Transcrições ({modulo.transcricoes.length})</h2>
        {modulo.transcricoes.length === 0 && (
          <p className="mt-3 text-suave">Nenhuma transcrição neste módulo ainda.</p>
        )}
        <ul className="mt-4 flex flex-col gap-3">
          {modulo.transcricoes.map((transcricao) => (
            <li key={transcricao.id} className={cartao}>
              <Link
                href={`/transcricoes/${transcricao.id}`}
                className={`${ligacao} font-semibold break-words`}
              >
                {transcricao.titulo}
              </Link>
              <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-suave">
                <span>{nomeDoTipo(transcricao)}</span>
                <span>{dataCurta(transcricao.criada_em)}</span>
                {transcricao.link && <LinkExterno href={transcricao.link} />}
              </p>
            </li>
          ))}
        </ul>
      </section>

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
