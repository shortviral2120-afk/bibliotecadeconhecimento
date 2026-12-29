export const TIPOS_FONTE = {
  podcast: "Podcast",
  curso: "Curso",
  mentoria: "Mentoria",
  call: "Call",
  video: "Vídeo",
  outro: "Outro",
} as const;

export type TipoFonte = keyof typeof TIPOS_FONTE;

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
  transcricoes: (Fonte & { tipo_fonte: TipoFonte; organizada: boolean; criada_em: string })[];
};

export type Transcricao = Fonte & {
  tipo_fonte: TipoFonte;
  texto: string;
  organizada: boolean;
  criada_em: string;
  modulos: string[];
};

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

export type Achado = { id: string; titulo: string; detalhe: string; trecho: string };
export type Achados = { ideias: Achado[]; transcricoes: Achado[] };
