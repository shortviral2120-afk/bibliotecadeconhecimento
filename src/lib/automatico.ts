import "server-only";
import type { Automatico } from "./armazenamento";

/**
 * Avisa a tarefa da pessoa no Claude (na nuvem) que há uma transcrição para resumir. Usa a
 * assinatura dela, sem cobrança por uso. O código só serve para esta transcrição e tem validade.
 * Devolve o motivo da falha, ou "" se deu certo.
 */
export async function acionar({ tarefa, token }: Automatico, transcricao: string, codigo: string) {
  try {
    const resposta = await fetch(
      `https://api.anthropic.com/v1/claude_code/routines/${tarefa}/fire`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "anthropic-beta": "experimental-cc-routine-2026-04-01",
          "anthropic-version": "2023-06-01",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ text: `transcricao: ${transcricao}\ncodigo: ${codigo}` }),
        signal: AbortSignal.timeout(30_000),
      },
    );
    if (resposta.ok) return "";
    console.error("O Claude recusou o pedido de resumo", resposta.status, await resposta.text());
    if (resposta.status === 429) return "O limite do seu plano no Claude acabou por agora.";
    if ([401, 403, 404].includes(resposta.status)) return "O Claude recusou o código de ligação.";
    return `O Claude respondeu com erro ${resposta.status}.`;
  } catch (erro) {
    console.error("Erro ao pedir o resumo", erro);
    return "Não consegui falar com o Claude.";
  }
}
