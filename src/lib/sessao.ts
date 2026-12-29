import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE_SESSAO = "sessao";
// 400 dias é o máximo que os navegadores aceitam.
export const DURACAO_SESSAO = 400 * 24 * 60 * 60;
const TAMANHO_MINIMO_SENHA = 12;

function configuracao() {
  const senha = process.env.APP_SENHA ?? "";
  const segredo = process.env.SESSION_SECRET ?? "";
  if (senha.length < TAMANHO_MINIMO_SENHA || segredo.length < 32) return null;
  return { senha, segredo };
}

/** O que falta configurar na Vercel para o login funcionar. Só nomes, nunca valores. */
export function pendenciasDoLogin() {
  if (configuracao()) return [];
  const { APP_SENHA, SESSION_SECRET, TOKEN_EXTENSAO, BLOB_STORE_ID, BLOB_READ_WRITE_TOKEN } =
    process.env;
  const pendencias: string[] = [];
  if (!APP_SENHA) pendencias.push("APP_SENHA não foi criada");
  else if (APP_SENHA.length < TAMANHO_MINIMO_SENHA) {
    pendencias.push(`APP_SENHA tem menos de ${TAMANHO_MINIMO_SENHA} caracteres`);
  }
  if (!SESSION_SECRET) pendencias.push("SESSION_SECRET não foi criada");
  else if (SESSION_SECRET.length < 32) pendencias.push("SESSION_SECRET está incompleta");
  if (!TOKEN_EXTENSAO) pendencias.push("TOKEN_EXTENSAO não foi criada");
  if (!BLOB_STORE_ID && !BLOB_READ_WRITE_TOKEN) {
    pendencias.push("O Blob não está conectado ao projeto");
  }
  return pendencias;
}

function iguais(a: string, b: string) {
  const resumo = (texto: string) => createHash("sha256").update(texto).digest();
  return timingSafeEqual(resumo(a), resumo(b));
}

export function senhaCorreta(tentativa: string) {
  const config = configuracao();
  return config !== null && iguais(tentativa, config.senha);
}

export function tokenDaExtensaoCorreto(tentativa: string) {
  const token = process.env.TOKEN_EXTENSAO ?? "";
  return token.length >= 32 && iguais(tentativa, token);
}

// A senha entra na assinatura: trocar a senha desconecta todos os aparelhos.
function assinar(validade: string, config: { senha: string; segredo: string }) {
  return createHmac("sha256", config.segredo)
    .update(`${validade}:${config.senha}`)
    .digest("hex");
}

export function criarSessao() {
  const config = configuracao();
  if (!config) throw new Error("Login não configurado");
  const validade = String(Date.now() + DURACAO_SESSAO * 1000);
  return `${validade}.${assinar(validade, config)}`;
}

export function sessaoValida(valor: string | undefined) {
  const config = configuracao();
  if (!config || !valor) return false;
  const [validade, assinatura] = valor.split(".");
  if (!validade || !assinatura) return false;
  return iguais(assinatura, assinar(validade, config)) && Number(validade) > Date.now();
}
