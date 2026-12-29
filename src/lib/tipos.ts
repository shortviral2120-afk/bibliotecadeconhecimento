export const TIPOS_FONTE = {
  podcast: "Podcast",
  curso: "Curso",
  mentoria: "Mentoria",
  call: "Call",
  video: "Vídeo",
  outro: "Outro",
} as const;

export type TipoFonte = keyof typeof TIPOS_FONTE;

type Tipo = { tipo_fonte: TipoFonte; tipo_outro?: string };

export const nomeDoTipo = ({ tipo_fonte, tipo_outro }: Tipo) =>
  (tipo_fonte === "outro" && tipo_outro) || TIPOS_FONTE[tipo_fonte];

/** Feito pelo comando /organizar a partir da transcrição. */
export type Resumo = {
  visao_geral: string;
  pontos_principais: string[];
  secoes: { titulo: string; texto: string; pontos: string[] }[];
  mapa: { centro: string; ramos: { titulo: string; itens: string[] }[] };
};

export type Modulo = {
  id: string;
  nome: string;
  descricao: string;
  geral: boolean;
  ideias: number;
  transcricoes: number;
};

/** Dentro de um módulo, junta o material de um curso, podcast etc. */
export type Pasta = { id: string; nome: string; modulo_id: string };

export type Fonte = { id: string; titulo: string; link: string | null };

export type IdeiaDoModulo = {
  id: string;
  titulo: string;
  explicacao: string;
  trecho_original: string;
  favorita: boolean;
  fonte: Fonte | null;
};

export type ItemTranscricao = Fonte & Tipo & { criada_em: string };

export type ConteudoModulo = {
  id: string;
  nome: string;
  descricao: string;
  ideias: IdeiaDoModulo[];
  pastas: (Pasta & { transcricoes: number })[];
  /** Só as que estão fora de pastas. */
  transcricoes: ItemTranscricao[];
};

export type Transcricao = ItemTranscricao & { modulos: string[]; pastas?: string[] };

export type Ideia = {
  id: string;
  titulo: string;
  explicacao: string;
  trecho_original: string;
  modulo_id: string;
  favorita: boolean;
  criada_em: string;
  fonte: Fonte | null;
};

export type Achado = {
  id: string;
  titulo: string;
  detalhe: string;
  trecho: string;
  /** Achado só no resumo, não no texto da transcrição. */
  noResumo?: boolean;
};
export type Achados = { ideias: Achado[]; transcricoes: Achado[] };

export const textoDoResumo = ({ visao_geral, pontos_principais, secoes, mapa }: Resumo) =>
  [
    visao_geral,
    ...pontos_principais,
    ...secoes.flatMap((s) => [s.titulo, s.texto, ...s.pontos]),
    mapa.centro,
    ...mapa.ramos.flatMap((r) => [r.titulo, ...r.itens]),
  ].join("\n");
