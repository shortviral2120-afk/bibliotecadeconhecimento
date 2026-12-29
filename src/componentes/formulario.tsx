"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";

type Props = {
  acao: (dados: FormData) => Promise<string>;
  children: ReactNode;
  /** Pergunta de confirmação, para ações que não têm volta. */
  confirmar?: string;
  aoConcluir?: (formulario: HTMLFormElement, dados: FormData) => void;
  sucesso?: string;
  className?: string;
};

/** Envia sem limpar os campos, para nada se perder se der erro. */
export function Formulario({ acao, children, confirmar, aoConcluir, sucesso, className }: Props) {
  const [aviso, setAviso] = useState({ erro: "", concluido: false });
  const [enviando, iniciar] = useTransition();

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (confirmar && !window.confirm(confirmar)) return;
    const formulario = evento.currentTarget;
    const dados = new FormData(formulario);
    setAviso({ erro: "", concluido: false });
    iniciar(async () => {
      try {
        const erro = await acao(dados);
        setAviso({ erro, concluido: !erro });
        if (!erro) aoConcluir?.(formulario, dados);
      } catch (erro) {
        unstable_rethrow(erro);
        setAviso({
          erro: "Não consegui enviar. Confira a internet e tente de novo.",
          concluido: false,
        });
      }
    });
  }

  return (
    <form onSubmit={enviar} className={className}>
      <fieldset disabled={enviando} className="contents">
        {children}
      </fieldset>
      {aviso.erro && (
        <p role="alert" className="text-erro">
          {aviso.erro}
        </p>
      )}
      {sucesso && aviso.concluido && (
        <p role="status" className="text-suave">
          {sucesso}
        </p>
      )}
    </form>
  );
}
