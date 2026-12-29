import Form from "next/form";
import Link from "next/link";
import { botaoPrincipal, cartao, entrada } from "@/componentes/estilos";
import { ErroArmazenamento } from "@/lib/armazenamento";
import { buscar, contarNaoOrganizadas, listarModulos } from "@/lib/dados";
import { TIPOS_FONTE, type Achados, type TipoFonte } from "@/lib/tipos";

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

async function carregar() {
  try {
    const [modulos, pendentes] = await Promise.all([listarModulos(), contarNaoOrganizadas()]);
    return { modulos, pendentes };
  } catch (erro) {
    if (erro instanceof ErroArmazenamento) return { falha: erro.message };
    throw erro;
  }
}

function ListaAchados({
  titulo,
  achados,
  endereco,
}: {
  titulo: string;
  achados: (Achados["ideias"][number] & { rotulo: string })[];
  endereco: (id: string) => string;
}) {
  if (achados.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      <ul className="mt-3 flex flex-col gap-3">
        {achados.map((achado) => (
          <li key={achado.id}>
            <Link href={endereco(achado.id)} className={`${cartao} block hover:border-destaque`}>
              <span className="block font-semibold break-words">{achado.titulo}</span>
              <span className="block text-sm text-suave">{achado.rotulo}</span>
              <span className="mt-2 block break-words">{achado.trecho}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

async function Resultados({ termo }: { termo: string }) {
  const { ideias, transcricoes } = await buscar(termo);
  if (ideias.length + transcricoes.length === 0) {
    return <p className="mt-8">Nada encontrado para “{termo}”.</p>;
  }
  return (
    <>
      <ListaAchados
        titulo="Ideias"
        achados={ideias.map((a) => ({ ...a, rotulo: a.detalhe }))}
        endereco={(id) => `/ideias/${id}`}
      />
      <ListaAchados
        titulo="Transcrições"
        achados={transcricoes.map((a) => ({ ...a, rotulo: TIPOS_FONTE[a.detalhe as TipoFonte] }))}
        endereco={(id) => `/transcricoes/${id}?q=${encodeURIComponent(termo)}`}
      />
    </>
  );
}

export default async function Inicio({ searchParams }: PageProps<"/">) {
  const { q } = await searchParams;
  const termo = typeof q === "string" ? q.trim() : "";
  const dados = await carregar();

  if ("falha" in dados) {
    return (
      <p role="alert" className="text-erro">
        {dados.falha}
      </p>
    );
  }
  const { modulos, pendentes } = dados;

  return (
    <>
      <h1 className="sr-only">Biblioteca de Conhecimento</h1>
      <Form action="/" role="search" className="flex gap-2">
        <input
          key={termo}
          type="search"
          name="q"
          defaultValue={termo}
          aria-label="Buscar em tudo"
          placeholder="Buscar em tudo"
          className={entrada}
        />
        <button className={botaoPrincipal}>Buscar</button>
      </Form>

      {termo ? (
        <Resultados termo={termo} />
      ) : (
        <>
          {pendentes > 0 && (
            <p className="mt-6 rounded-lg bg-aviso px-4 py-3">
              {plural(
                pendentes,
                "transcrição ainda não foi organizada",
                "transcrições ainda não foram organizadas",
              )}
              .
            </p>
          )}
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {modulos.map((modulo) => (
              <li key={modulo.id}>
                <Link
                  href={`/modulos/${modulo.id}`}
                  className={`${cartao} flex h-full flex-col hover:border-destaque`}
                >
                  <span className="font-semibold break-words">{modulo.nome}</span>
                  <span className="mt-1 mb-4 text-suave break-words">{modulo.descricao}</span>
                  <span className="mt-auto text-sm">
                    {plural(modulo.ideias, "ideia", "ideias")},{" "}
                    {plural(modulo.transcricoes, "transcrição", "transcrições")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
