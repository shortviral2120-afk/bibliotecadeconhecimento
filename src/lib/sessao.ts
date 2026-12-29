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

export function loginConfigurado() {
  return configuracao() !== null;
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
