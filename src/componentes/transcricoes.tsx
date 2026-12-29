import Link from "next/link";
import { dataCurta } from "@/lib/data";
import { nomeDoTipo, type ItemTranscricao, type Pasta } from "@/lib/tipos";
import { cartao, ligacao } from "./estilos";
import { LinkExterno } from "./fonte";
import { MoverPara } from "./mover";

type Props = {
  transcricoes: ItemTranscricao[];
  modulo: string;
  /** Pastas do módulo, para mudar cada transcrição de lugar. */
  pastas: Pick<Pasta, "id" | "nome">[];
  /** A pasta aberta, se houver. */
  atual?: string;
};

export function ListaTranscricoes({ transcricoes, modulo, pastas, atual = "" }: Props) {
  return (
    <ul className="mt-4 flex flex-col gap-3">
      {transcricoes.map((transcricao) => (
        <li
          key={transcricao.id}
          className={`${cartao} flex flex-wrap items-center justify-between gap-x-6 gap-y-3`}
        >
          <div className="min-w-0">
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
          </div>
          {pastas.length > 0 && (
            <MoverPara
              transcricao={transcricao}
              modulo={modulo}
              pastas={pastas}
              atual={atual}
            />
          )}
        </li>
      ))}
    </ul>
  );
}
