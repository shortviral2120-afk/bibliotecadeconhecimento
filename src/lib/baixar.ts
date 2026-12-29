import "server-only";

/** Resposta que o navegador baixa como arquivo, aceitando acentos no nome. */
export function baixar(conteudo: string, nome: string, extensao: string, tipo: string) {
  const limpo = nome.replace(/[\\/:*?"<>|\p{Cc}]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 100);
  const arquivo = encodeURIComponent(`${limpo || "biblioteca"}.${extensao}`).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return new Response(conteudo, {
    headers: {
      "Content-Type": `${tipo}; charset=utf-8`,
      "Content-Disposition": `attachment; filename="biblioteca.${extensao}"; filename*=UTF-8''${arquivo}`,
      "Cache-Control": "private, no-store",
    },
  });
}
