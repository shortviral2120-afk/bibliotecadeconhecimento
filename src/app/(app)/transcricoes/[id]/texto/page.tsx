import type { Metadata } from "next";
import { apagarTranscricao, editarTranscricao } from "@/app/acoes";
import { CampoLink, CampoTitulo, EscolherModulos } from "@/componentes/campos";
import { botaoApagar, botaoComum, botaoPrincipal, cartao } from "@/componentes/estilos";
import { Formulario } from "@/componentes/formulario";
import { CampoTipo } from "@/componentes/tipo";
import { Voltar } from "@/componentes/voltar";
import { lerTranscricao, listarModulos } from "@/lib/dados";
import { Copiar } from "./copiar";
import { Leitura } from "./leitura";
import { SalvarIdeia } from "./salvar-ideia";

export const metadata: Metadata = { title: "Transcrição" };

export default async function PaginaTranscricao({
  params,
  searchParams,
}: PageProps<"/transcricoes/[id]/texto">) {
  const [{ id }, { q }] = await Promise.all([params, searchParams]);
  const [transcricao, modulos] = await Promise.all([lerTranscricao(id), listarModulos()]);

  return (
    <div className="mx-auto max-w-2xl pb-24">
      <Voltar href={`/transcricoes/${id}`}>Voltar ao resumo</Voltar>
      <h1 className="mb-5 text-2xl font-semibold break-words">{transcricao.titulo}</h1>
      <Copiar texto={transcricao.texto} />

      <Leitura texto={transcricao.texto} termoInicial={typeof q === "string" ? q.trim() : ""} />

      <details className={`${cartao} mt-10`}>
        <summary className="cursor-pointer font-medium">Editar, baixar ou apagar</summary>
        <Formulario acao={editarTranscricao} sucesso="Salvo." className="mt-4 flex flex-col gap-4">
          <input type="hidden" name="id" value={transcricao.id} />
          <CampoTitulo valor={transcricao.titulo} />
          <CampoTipo valor={transcricao.tipo_fonte} outro={transcricao.tipo_outro} />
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
      <SalvarIdeia
        transcricao={{ id: transcricao.id, titulo: transcricao.titulo }}
        modulos={modulos.map(({ id, nome }) => ({ id, nome }))}
        moduloInicial={modulos.find((m) => transcricao.modulos.includes(m.id))?.id}
      />
    </div>
  );
}
