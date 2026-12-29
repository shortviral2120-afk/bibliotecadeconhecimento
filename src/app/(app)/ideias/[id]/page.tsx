import type { Metadata } from "next";
import { apagarIdeia, editarIdeia, favoritarIdeia } from "@/app/acoes";
import { CampoTitulo, EscolherModulo } from "@/componentes/campos";
import { botaoApagar, botaoComum, botaoPrincipal, entrada } from "@/componentes/estilos";
import { Fonte } from "@/componentes/fonte";
import { Formulario } from "@/componentes/formulario";
import { lerIdeia, listarModulos } from "@/lib/dados";

export const metadata: Metadata = { title: "Ideia" };

export default async function PaginaIdeia({ params }: PageProps<"/ideias/[id]">) {
  const { id } = await params;
  const [ideia, modulos] = await Promise.all([lerIdeia(id), listarModulos()]);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Ideia</h1>
        <Formulario acao={favoritarIdeia}>
          <input type="hidden" name="id" value={ideia.id} />
          <input type="hidden" name="favorita" value={ideia.favorita ? "nao" : "sim"} />
          <button aria-pressed={ideia.favorita} className={botaoComum}>
            {ideia.favorita ? "★ Favorita" : "☆ Favoritar"}
          </button>
        </Formulario>
      </div>
      <div className="mt-2">
        <Fonte fonte={ideia.fonte} />
      </div>

      <Formulario acao={editarIdeia} sucesso="Salvo." className="mt-6 flex flex-col gap-4">
        <input type="hidden" name="id" value={ideia.id} />
        <CampoTitulo valor={ideia.titulo} />
        <EscolherModulo modulos={modulos} valor={ideia.modulo_id} />
        <label className="block">
          <span className="mb-1 block font-medium">Explicação</span>
          <textarea
            name="explicacao"
            rows={5}
            defaultValue={ideia.explicacao}
            className={`${entrada} leading-relaxed`}
          />
        </label>
        <label className="block">
          <span className="mb-1 block font-medium">Trecho original</span>
          <textarea
            name="trecho"
            rows={7}
            defaultValue={ideia.trecho_original}
            className={`${entrada} leading-relaxed`}
          />
        </label>
        <button className={botaoPrincipal}>Salvar alterações</button>
      </Formulario>

      <Formulario
        acao={apagarIdeia}
        confirmar="Apagar esta ideia? Não dá para desfazer."
        className="mt-8 border-t border-borda pt-6"
      >
        <input type="hidden" name="id" value={ideia.id} />
        <input type="hidden" name="modulo" value={ideia.modulo_id} />
        <button className={botaoApagar}>Apagar ideia</button>
      </Formulario>
    </div>
  );
}
