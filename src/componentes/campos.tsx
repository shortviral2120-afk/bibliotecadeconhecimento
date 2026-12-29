import type { Modulo } from "@/lib/tipos";
import { entrada } from "./estilos";

export function CampoTitulo({ valor }: { valor?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block font-medium">Título</span>
      <input name="titulo" required defaultValue={valor} className={entrada} />
    </label>
  );
}

export function CampoLink({ valor }: { valor?: string | null }) {
  return (
    <label className="block">
      <span className="mb-1 block font-medium">Link (opcional)</span>
      <input name="link" inputMode="url" defaultValue={valor ?? ""} className={entrada} />
    </label>
  );
}

type Opcoes = { modulos: Pick<Modulo, "id" | "nome">[] };

export function EscolherModulos({ modulos, marcados = [] }: Opcoes & { marcados?: string[] }) {
  return (
    <fieldset>
      <legend className="mb-1 font-medium">Módulos</legend>
      <div className="grid gap-x-4 sm:grid-cols-2">
        {modulos.map((modulo) => (
          <label key={modulo.id} className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              name="modulos"
              value={modulo.id}
              defaultChecked={marcados.includes(modulo.id)}
              className="size-5 shrink-0 accent-destaque"
            />
            {modulo.nome}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function EscolherModulo({ modulos, valor }: Opcoes & { valor?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block font-medium">Módulo</span>
      <select name="modulo" defaultValue={valor} className={`${entrada} h-12`}>
        {modulos.map((modulo) => (
          <option key={modulo.id} value={modulo.id}>
            {modulo.nome}
          </option>
        ))}
      </select>
    </label>
  );
}
