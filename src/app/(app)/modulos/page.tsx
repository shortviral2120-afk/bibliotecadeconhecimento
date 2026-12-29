import type { Metadata } from "next";
import { apagarModulo, criarModulo, editarModulo, moverModulo } from "@/app/acoes";
import { botaoApagar, botaoComum, cartao, entrada } from "@/componentes/estilos";
import { Formulario } from "@/componentes/formulario";
import { Voltar } from "@/componentes/voltar";
import { listarModulos } from "@/lib/dados";
import { NovoModulo } from "./novo";

export const metadata: Metadata = { title: "Módulos" };

export default async function Modulos() {
  const modulos = await listarModulos();

  return (
    <>
      <Voltar href="/">Menu principal</Voltar>
      <h1 className="text-2xl font-semibold">Módulos</h1>
      <NovoModulo acao={criarModulo} />

      <ul className="mt-6 flex flex-col gap-4">
        {modulos.map((modulo, posicao) => (
          <li key={modulo.id} className={cartao}>
            <Formulario acao={editarModulo} sucesso="Salvo." className="flex flex-col gap-3">
              <input type="hidden" name="id" value={modulo.id} />
              <input
                name="nome"
                aria-label="Nome"
                required
                defaultValue={modulo.nome}
                className={`${entrada} font-semibold`}
              />
              <input
                name="descricao"
                aria-label={`Descrição de ${modulo.nome}`}
                placeholder="Descrição curta"
                defaultValue={modulo.descricao}
                className={entrada}
              />
              <button className={`${botaoComum} self-start`}>Salvar</button>
            </Formulario>
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-borda pt-3">
              <Formulario acao={moverModulo} className="flex flex-wrap gap-2">
                <input type="hidden" name="id" value={modulo.id} />
                <input type="hidden" name="direcao" value="subir" />
                <button
                  disabled={posicao === 0}
                  aria-label={`Subir ${modulo.nome}`}
                  className={botaoComum}
                >
                  Subir
                </button>
              </Formulario>
              <Formulario acao={moverModulo} className="flex flex-wrap gap-2">
                <input type="hidden" name="id" value={modulo.id} />
                <input type="hidden" name="direcao" value="descer" />
                <button
                  disabled={posicao === modulos.length - 1}
                  aria-label={`Descer ${modulo.nome}`}
                  className={botaoComum}
                >
                  Descer
                </button>
              </Formulario>
              {!modulo.geral && (
                <Formulario
                  acao={apagarModulo}
                  confirmar={`Apagar o módulo "${modulo.nome}"? As ideias e transcrições dele vão para o Geral.`}
                  className="ml-auto flex flex-wrap gap-2"
                >
                  <input type="hidden" name="id" value={modulo.id} />
                  <button aria-label={`Apagar ${modulo.nome}`} className={botaoApagar}>
                    Apagar
                  </button>
                </Formulario>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
