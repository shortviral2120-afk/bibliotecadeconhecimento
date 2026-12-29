"use client";

import { useRef, useState } from "react";
import { criarTranscricao } from "@/app/acoes";
import { CampoLink, CampoTitulo, EscolherModulos } from "@/componentes/campos";
import { botaoPrincipal, entrada } from "@/componentes/estilos";
import { Formulario } from "@/componentes/formulario";
import { TIPOS_FONTE } from "@/lib/tipos";

// A Vercel recusa envios acima de 4,5 MB.
const LIMITE_BYTES = 3_500_000;
const AVISO_LIMITE = "O texto é grande demais. O limite é 3,5 MB; divida em duas partes.";

/** Lê em UTF-8 ou, em arquivos antigos do Windows, na codificação deles. */
function decodificar(bytes: ArrayBuffer) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

export function FormularioAdicionar({ modulos }: { modulos: { id: string; nome: string }[] }) {
  const texto = useRef<HTMLTextAreaElement>(null);
  const [aviso, setAviso] = useState("");

  async function lerArquivo(campo: HTMLInputElement) {
    const arquivo = campo.files?.[0];
    if (!arquivo || !texto.current) return;
    if (arquivo.size > LIMITE_BYTES) {
      campo.value = "";
      setAviso(AVISO_LIMITE);
      return;
    }
    setAviso("");
    texto.current.value = decodificar(await arquivo.arrayBuffer());
    const titulo = campo.form?.elements.namedItem("titulo");
    if (titulo instanceof HTMLInputElement && !titulo.value) {
      titulo.value = arquivo.name.replace(/\.txt$/i, "");
    }
  }

  async function enviar(dados: FormData) {
    if (new Blob([String(dados.get("texto"))]).size > LIMITE_BYTES) return AVISO_LIMITE;
    return criarTranscricao(dados);
  }

  return (
    <Formulario acao={enviar} className="mt-6 flex flex-col gap-5">
      <label className="block">
        <span className="mb-1 block font-medium">Arquivo .txt (ou cole o texto abaixo)</span>
        <input
          type="file"
          accept=".txt,text/plain"
          onChange={(evento) => lerArquivo(evento.currentTarget)}
          className={entrada}
        />
      </label>
      {aviso && (
        <p role="alert" className="text-erro">
          {aviso}
        </p>
      )}
      <label className="block">
        <span className="mb-1 block font-medium">Texto</span>
        <textarea
          ref={texto}
          name="texto"
          required
          rows={10}
          className={`${entrada} leading-relaxed`}
        />
      </label>
      <CampoTitulo />
      <label className="block">
        <span className="mb-1 block font-medium">Tipo de fonte</span>
        <select name="tipo" className={`${entrada} h-12`}>
          {Object.entries(TIPOS_FONTE).map(([valor, nome]) => (
            <option key={valor} value={valor}>
              {nome}
            </option>
          ))}
        </select>
      </label>
      <CampoLink />
      <EscolherModulos modulos={modulos} />
      <p className="text-sm text-suave">Sem módulo marcado, a transcrição fica no Geral.</p>
      <button className={botaoPrincipal}>Adicionar</button>
    </Formulario>
  );
}
