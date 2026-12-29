import type { Metadata } from "next";
import { apagarTranscricao, editarTranscricao } from "@/app/acoes";
import { CampoLink, CampoTitulo, EscolherModulos } from "@/componentes/campos";
import { botaoApagar, botaoComum, botaoPrincipal, cartao } from "@/componentes/estilos";
import { LinkExterno } from "@/componentes/fonte";
import { Formulario } from "@/componentes/formulario";
import { dataCurta } from "@/lib/data";
import { lerTranscricao, listarModulos } from "@/lib/dados";
import { TIPOS_FONTE } from "@/lib/tipos";
import { Leitura } from "./leitura";
import { SalvarIdeia } from "./salvar-ideia";

export const metadata: Metadata = { title: "Transcrição" };

export default async function PaginaTranscricao({
  params,
  searchParams,
}: PageProps<"/transcricoes/[id]">) {
  const [{ id }, { q }] = await Promise.all([params, searchParams]);
  const [transcricao, modulos] = await Promise.all([lerTranscricao(id), listarModulos()]);
  const nomes = modulos.filter((m) => transcricao.modulos.includes(m.id)).map((m) => m.nome);

  return (
    <div className="mx-auto max-w-2xl pb-24">
      <h1 className="text-2xl font-semibold break-words">{transcricao.titulo}</h1>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-suave">
        <span>{TIPOS_FONTE[transcricao.tipo_fonte]}</span>
        <span>{dataCurta(transcricao.criada_em)}</span>
        <span>{transcricao.organizada ? "Organizada" : "Não organizada"}</span>
        {transcricao.link && <LinkExterno href={transcricao.link} />}
      </p>
      <p className="mt-1 text-sm text-suave">{nomes.join(", ")}</p>

      <details className={`${cartao} mt-5`}>
        <summary className="cursor-pointer font-medium">Editar, baixar ou apagar</summary>
        <Formulario acao={editarTranscricao} sucesso="Salvo." className="mt-4 flex flex-col gap-4">
          <input type="hidden" name="id" value={transcricao.id} />
          <CampoTitulo valor={transcricao.titulo} />
          <CampoLink valor={transcricao.link} />
          <EscolherModulos modulos={modulos} marcados={transcricao.modulos} />
          <button className={botaoPrincipal}>Salvar alterações</button>
        </Formulario>
        <div className="mt-5 flex flex-wrap justify-between gap-3 border-t border-borda pt-5">
          <a href={`/transcricoes/${transcricao.id}/txt`} download className={botaoComum}>
            Baixar .txt
          </a>
          <Formulario
            acao={apagarTranscricao}
            confirmar="Apagar esta transcrição? Não dá para desfazer. As ideias salvas dela continuam nos módulos."
          >
            <input type="hidden" name="id" value={transcricao.id} />
            <button className={botaoApagar}>Apagar transcrição</button>
          </Formulario>
        </div>
      </details>

      <Leitura texto={transcricao.texto} termoInicial={typeof q === "string" ? q : ""} />
      <SalvarIdeia
        transcricao={{ id: transcricao.id, titulo: transcricao.titulo }}
        modulos={modulos.map(({ id, nome }) => ({ id, nome }))}
        moduloInicial={modulos.find((m) => transcricao.modulos.includes(m.id))?.id}
      />
    </div>
  );
}
