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

export type Fonte = { id: string; titulo: string; link: string | null };

export type IdeiaDoModulo = {
  id: string;
  titulo: string;
  explicacao: string;
  trecho_original: string;
  favorita: boolean;
  fonte: Fonte | null;
};

export type ConteudoModulo = {
  id: string;
  nome: string;
  descricao: string;
  ideias: IdeiaDoModulo[];
  transcricoes: (Fonte & Tipo & { criada_em: string })[];
};

export type Transcricao = Fonte & Tipo & { criada_em: string; modulos: string[] };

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
