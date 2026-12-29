// Liga o comando /organizar do Claude Code ao app. Não usa nenhuma API de inteligência artificial.
import { createHash, randomBytes } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const RAIZ = resolve(import.meta.dirname, "..");
const ARQUIVO_CHAVE = join(RAIZ, ".env.local");
const ENDERECO = process.env.BIBLIOTECA_ENDERECO ?? "https://bibliotecadeconhecimento.vercel.app";
const TAMANHO_PARTE = 30_000;
const TAMANHO_LINHA = 1_000;

function lerChave() {
  if (process.env.CHAVE_ORGANIZAR) return process.env.CHAVE_ORGANIZAR;
  if (!existsSync(ARQUIVO_CHAVE)) return "";
  return /^CHAVE_ORGANIZAR=(.+)$/m.exec(readFileSync(ARQUIVO_CHAVE, "utf8"))?.[1].trim() ?? "";
}

function pastaDe(id) {
  if (!/^[0-9a-f-]{36}$/.test(id ?? "")) throw new Error("Diga o id da transcrição.");
  return join(RAIZ, ".organizar", id);
}

async function chamar(consulta = "", corpo) {
  const resposta = await fetch(`${ENDERECO}/api/organizar${consulta}`, {
    method: corpo ? "POST" : "GET",
    headers: { Authorization: `Bearer ${lerChave()}`, "Content-Type": "application/json" },
    body: corpo && JSON.stringify(corpo),
    signal: AbortSignal.timeout(60_000),
  }).catch(() => {
    throw new Error("Não consegui falar com o app. Confira a internet.");
  });
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok || !dados) throw new Error(dados?.erro ?? `O app respondeu ${resposta.status}.`);
  return dados;
}

/** Quebra só em espaços, para nenhuma linha ou parte ficar grande demais para ser lida inteira. */
function dividir(texto) {
  const linhas = texto.split("\n").flatMap((linha) => {
    const pedacos = [];
    while (linha.length > TAMANHO_LINHA) {
      const espaco = linha.lastIndexOf(" ", TAMANHO_LINHA);
      const corte = espaco > 0 ? espaco : TAMANHO_LINHA;
      pedacos.push(linha.slice(0, corte));
      linha = linha.slice(espaco > 0 ? corte + 1 : corte);
    }
    return [...pedacos, linha];
  });
  const partes = [""];
  for (const linha of linhas) {
    if (partes.at(-1) && partes.at(-1).length + linha.length > TAMANHO_PARTE) partes.push("");
    partes[partes.length - 1] += `${linha}\n`;
  }
  return partes;
}

const comandos = {
  ligar() {
    let chave = lerChave();
    if (!chave) {
      chave = randomBytes(32).toString("hex");
      appendFileSync(ARQUIVO_CHAVE, `\n# Chave do comando /organizar\nCHAVE_ORGANIZAR=${chave}\n`);
    }
    // O link leva só a impressão digital: com ela não dá para descobrir nem usar a chave.
    const codigo = createHash("sha256").update(chave).digest("hex");
    console.log(`Abra e clique em Autorizar:\n${ENDERECO}/organizador?codigo=${codigo}`);
  },

  async listar() {
    console.log(JSON.stringify(await chamar(), null, 2));
  },

  async ler(id) {
    const pasta = pastaDe(id);
    const { texto, ideias, ...ficha } = await chamar(`?id=${id}`);
    rmSync(pasta, { recursive: true, force: true });
    mkdirSync(pasta, { recursive: true });
    const partes = dividir(texto).map((parte, i) => {
      const arquivo = join(pasta, `parte-${i + 1}.txt`);
      writeFileSync(arquivo, parte);
      return arquivo;
    });
    const existentes = join(pasta, "ideias-existentes.json");
    writeFileSync(existentes, JSON.stringify(ideias, null, 2));
    const gravar_em = join(pasta, "ideias.json");
    console.log(
      JSON.stringify({ ...ficha, caracteres: texto.length, partes, existentes, gravar_em }, null, 2),
    );
  },

  async salvar(id) {
    const pasta = pastaDe(id);
    const { ideias, modulos_novos } = JSON.parse(readFileSync(join(pasta, "ideias.json"), "utf8"));
    const salvo = await chamar("", { id, ideias, modulos_novos });
    rmSync(pasta, { recursive: true, force: true });
    console.log(`Salvo: ${salvo.ideias} ideias. Transcrição marcada como organizada.`);
  },
};

const [nome, ...argumentos] = process.argv.slice(2);
try {
  if (!Object.hasOwn(comandos, nome ?? "")) throw new Error("Use: ligar, listar, ler ou salvar.");
  await comandos[nome](...argumentos);
} catch (erro) {
  console.error(erro.message);
  process.exitCode = 1;
}
