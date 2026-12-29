import type { Metadata } from "next";
import Link from "next/link";
import { pedirResumo } from "@/app/acoes";
import { botaoPrincipal, cartao } from "@/componentes/estilos";
import { LinkExterno } from "@/componentes/fonte";
import { Formulario } from "@/componentes/formulario";
import { Voltar } from "@/componentes/voltar";
import { dataCurta } from "@/lib/data";
import { lerTranscricaoResumida, listarModulos, listarPastas } from "@/lib/dados";
import { nomeDoTipo, type Resumo } from "@/lib/tipos";
import { Espera } from "./espera";
import { Mapa } from "./mapa";

export const metadata: Metadata = { title: "Resumo" };

const coluna = "mx-auto max-w-3xl";

function Pontos({ pontos }: { pontos: string[] }) {
  return (
    <ul className="mt-4 flex list-disc flex-col gap-2 pl-5 leading-relaxed marker:text-destaque">
      {pontos.map((ponto, i) => (
        <li key={i} className="pl-1 break-words">
          {ponto}
        </li>
      ))}
    </ul>
  );
}

function TextoResumo({ resumo }: { resumo: Resumo }) {
  return (
    <section className={`${coluna} mt-8`}>
      <h2 className="text-xl font-semibold">Resumo geral</h2>
      <div className={`${cartao} mt-4 sm:p-7`}>
        <p className="text-lg leading-relaxed break-words whitespace-pre-line">
          {resumo.visao_geral}
        </p>
        {resumo.pontos_principais.length > 0 && (
          <>
            <h3 className="mt-6 font-semibold">Pontos mais importantes</h3>
            <Pontos pontos={resumo.pontos_principais} />
          </>
        )}
      </div>
      <ol className="mt-5 flex flex-col gap-5">
        {resumo.secoes.map((secao, i) => (
          <li key={i} className={`${cartao} sm:p-7`}>
            <h3 className="text-lg font-semibold break-words text-destaque">{secao.titulo}</h3>
            <p className="mt-3 leading-relaxed break-words whitespace-pre-line">{secao.texto}</p>
            {secao.pontos.length > 0 && <Pontos pontos={secao.pontos} />}
          </li>
        ))}
      </ol>
    </section>
  );
}

function SemResumo({ id, fazendo, falha }: { id: string; fazendo: boolean; falha?: string }) {
  return (
    <div className={`${coluna} ${cartao} mt-8`}>
      {fazendo ? (
        <>
          <p className="font-semibold">O Claude está fazendo o resumo e o mapa mental</p>
          <p className="mt-1 text-suave">
            Leva alguns minutos. Eles aparecem aqui sozinhos, e você pode fechar esta página.
          </p>
          <Espera />
        </>
      ) : (
        <>
          <p className="mb-4">{falha ?? "Esta transcrição ainda não tem resumo nem mapa mental."}</p>
          <Formulario acao={pedirResumo} className="flex flex-col items-start gap-3">
            <input type="hidden" name="id" value={id} />
            <button className={botaoPrincipal}>{falha ? "Tentar de novo" : "Fazer resumo"}</button>
          </Formulario>
        </>
      )}
    </div>
  );
}

export default async function PaginaResumo({ params }: PageProps<"/transcricoes/[id]">) {
  const { id } = await params;
  const [transcricao, modulos, pastas] = await Promise.all([
    lerTranscricaoResumida(id),
    listarModulos(),
    listarPastas(),
  ]);
  const lugares = modulos
    .filter((m) => transcricao.modulos.includes(m.id))
    .map(({ id, nome }) => ({
      id,
      nome,
      pasta: pastas.find((p) => p.modulo_id === id && transcricao.pastas?.includes(p.id)),
    }));
  const [primeiro] = lugares;
  const { resumo } = transcricao;

  return (
    <>
      <div className={coluna}>
        {primeiro?.pasta ? (
          <Voltar href={`/modulos/${primeiro.id}/pastas/${primeiro.pasta.id}`}>
            {primeiro.pasta.nome}
          </Voltar>
        ) : primeiro ? (
          <Voltar href={`/modulos/${primeiro.id}`}>{primeiro.nome}</Voltar>
        ) : (
          <Voltar href="/">Menu principal</Voltar>
        )}
        <h1 className="text-3xl font-semibold break-words">{transcricao.titulo}</h1>
        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-suave">
          <span>{nomeDoTipo(transcricao)}</span>
          <span>{dataCurta(transcricao.criada_em)}</span>
          <span>
            {lugares.map((l) => (l.pasta ? `${l.nome} › ${l.pasta.nome}` : l.nome)).join(", ")}
          </span>
          {transcricao.link && <LinkExterno href={transcricao.link} />}
        </p>
      </div>

      {resumo ? (
        <>
          <TextoResumo resumo={resumo} />
          <section className="mt-12">
            <h2 className={`${coluna} text-xl font-semibold`}>Mapa mental</h2>
            <Mapa mapa={resumo.mapa} />
          </section>
        </>
      ) : (
        <SemResumo id={id} fazendo={transcricao.fazendo} falha={transcricao.falha} />
      )}

      <div className={`${coluna} mt-10`}>
        <Link href={`/transcricoes/${id}/texto`} className={`${botaoPrincipal} w-full`}>
          Ver transcrição completa
        </Link>
      </div>
    </>
  );
}
