"use client";

import { botaoPrincipal, cartao, entrada } from "@/componentes/estilos";
import { Formulario } from "@/componentes/formulario";

export function NovoModulo({ acao }: { acao: (dados: FormData) => Promise<string> }) {
  return (
    <Formulario
      acao={acao}
      aoConcluir={(formulario) => formulario.reset()}
      sucesso="Módulo criado no fim da lista."
      className={`${cartao} mt-6 flex flex-col gap-3`}
    >
      <h2 className="font-semibold">Novo módulo</h2>
      <input name="nome" aria-label="Nome" placeholder="Nome" required className={entrada} />
      <input
        name="descricao"
        aria-label="Descrição curta"
        placeholder="Descrição curta"
        className={entrada}
      />
      <button className={`${botaoPrincipal} self-start`}>Criar módulo</button>
    </Formulario>
  );
}
