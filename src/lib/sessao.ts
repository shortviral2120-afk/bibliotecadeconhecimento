import "server-only";
import {
  createHash,
  createHmac,
  randomBytes,
  scrypt as scryptComRetorno,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { criarAcesso, lerAcesso } from "./armazenamento";
import { DURACAO_SESSAO } from "./cookie";

const scrypt = promisify<string, string, number, Buffer>(scryptComRetorno);
const embaralhar = async (senha: string, sal: string) =>
  (await scrypt(senha.normalize("NFC"), sal, 64)).toString("hex");

export function iguais(a: string, b: string) {
  const resumo = (texto: string) => createHash("sha256").update(texto).digest();
  return timingSafeEqual(resumo(a), resumo(b));
}

/** Define a senha no primeiro uso. Falso se o app já tinha uma. */
export async function definirSenha(senha: string) {
  const sal = randomBytes(16).toString("hex");
  return criarAcesso({
    sal,
    senha: await embaralhar(senha, sal),
    segredo: randomBytes(32).toString("hex"),
    token: randomBytes(32).toString("hex"),
  });
}

export async function senhaCorreta(tentativa: string) {
  const acesso = await lerAcesso();
  return acesso !== null && iguais(await embaralhar(tentativa, acesso.sal), acesso.senha);
}

const assinar = (validade: string, segredo: string) =>
  createHmac("sha256", segredo).update(validade).digest("hex");

export async function criarSessao() {
  const acesso = await lerAcesso();
  if (!acesso) throw new Error("O app ainda não tem senha");
  const validade = String(Date.now() + DURACAO_SESSAO * 1000);
  return `${validade}.${assinar(validade, acesso.segredo)}`;
}

export async function sessaoValida(valor: string | undefined) {
  const [validade, assinatura] = (valor ?? "").split(".");
  if (!validade || !assinatura) return false;
  const acesso = await lerAcesso();
  if (!acesso) return false;
  return iguais(assinatura, assinar(validade, acesso.segredo)) && Number(validade) > Date.now();
}

export async function tokenDaExtensaoCorreto(tentativa: string) {
  if (!tentativa) return false;
  const acesso = await lerAcesso();
  return acesso !== null && iguais(tentativa, acesso.token);
}
