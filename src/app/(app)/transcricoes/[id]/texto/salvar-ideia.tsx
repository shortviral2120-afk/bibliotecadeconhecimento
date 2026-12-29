"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { salvarIdeia } from "@/app/acoes";
import { CampoTitulo, EscolherModulo } from "@/componentes/campos";
import { botaoComum, botaoPrincipal, entrada, ligacao } from "@/componentes/estilos";
import { Formulario } from "@/componentes/formulario";
import { trechoSelecionado } from "./selecao";

type Props = {
  transcricao: { id: string; titulo: string };
  modulos: { id: string; nome: string }[];
  moduloInicial?: string;
};

export function SalvarIdeia({ transcricao, modulos, moduloInicial }: Props) {
  const janela = useRef<HTMLDialogElement>(null);
  const [selecionado, setSelecionado] = useState("");
  // Trecho congelado ao abrir o formulário: no celular o toque desfaz a seleção.
  const [trecho, setTrecho] = useState("");
  const [salvoEm, setSalvoEm] = useState("");

  useEffect(() => {
    let espera: ReturnType<typeof setTimeout>;
    const aoSelecionar = () => {
      clearTimeout(espera);
      const novo = trechoSelecionado();
      if (novo) {
        setSelecionado(novo);
        setSalvoEm("");
      } else {
        // Dá tempo de o toque no botão valer antes de ele sumir.
        espera = setTimeout(() => setSelecionado(""), 400);
      }
    };
    document.addEventListener("selectionchange", aoSelecionar);
    return () => {
      clearTimeout(espera);
      document.removeEventListener("selectionchange", aoSelecionar);
    };
  }, []);

  useEffect(() => {
    if (trecho) janela.current?.showModal();
  }, [trecho]);

  const fechar = () => janela.current?.close();

  return (
    <>
      {(selecionado || salvoEm) && !trecho && (
        <div className="fixed inset-x-0 bottom-0 z-20 flex justify-center border-t border-borda bg-superficie px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {selecionado ? (
            <button
              type="button"
              onPointerDown={(evento) => evento.preventDefault()}
              onClick={() => setTrecho(selecionado)}
              className={`${botaoPrincipal} w-full max-w-sm`}
            >
              Salvar como ideia
            </button>
          ) : (
            <p role="status" className="flex min-h-11 items-center gap-4">
              Ideia salva.
              <Link href={`/modulos/${salvoEm}`} className={ligacao}>
                Ver no módulo
              </Link>
            </p>
          )}
        </div>
      )}

      <dialog
        ref={janela}
        onClose={() => {
          setTrecho("");
          setSelecionado("");
          document.getSelection()?.removeAllRanges();
        }}
        aria-labelledby="titulo-ideia"
        className="m-auto max-h-[90dvh] w-[min(36rem,calc(100vw-2rem))] overflow-y-auto rounded-xl bg-superficie p-5 text-texto backdrop:bg-black/50"
      >
        {trecho && (
          <Formulario
            acao={salvarIdeia}
            aoConcluir={(_formulario, dados) => {
              setSalvoEm(String(dados.get("modulo")));
              fechar();
            }}
            className="flex flex-col gap-4"
          >
            <h2 id="titulo-ideia" className="text-lg font-semibold">
              Salvar como ideia
            </h2>
            <input type="hidden" name="transcricao" value={transcricao.id} />
            <input type="hidden" name="trecho" value={trecho} />
            <CampoTitulo />
            <EscolherModulo modulos={modulos} valor={moduloInicial} />
            <label className="block">
              <span className="mb-1 block font-medium">Comentário (opcional)</span>
              <textarea name="explicacao" rows={3} className={entrada} />
            </label>
            <div>
              <p className="font-medium">Trecho</p>
              <p className="mt-1 max-h-36 overflow-y-auto break-words whitespace-pre-line text-suave">
                {trecho}
              </p>
              <p className="mt-2 text-sm break-words text-suave">Fonte: {transcricao.titulo}</p>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={fechar} className={botaoComum}>
                Cancelar
              </button>
              <button className={botaoPrincipal}>Salvar ideia</button>
            </div>
          </Formulario>
        )}
      </dialog>
    </>
  );
}
