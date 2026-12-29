# Biblioteca de Conhecimento

App pessoal que guarda transcrições e ideias por módulo.

Tudo fica no projeto da Vercel, em um Blob **privado** (aba Storage):

- `dados.json`: módulos, ideias e a ficha de cada transcrição.
- `transcricoes/<id>.txt`: o texto de cada transcrição.

- `acesso.json`: senha embaralhada e códigos internos, criados pelo app no primeiro uso.

Não há variáveis para preencher: a Vercel cria as do Blob quando ele é conectado ao projeto.
Para trocar a senha, apague `acesso.json` no Blob, publique de novo e abra o app. A extensão
precisa ser conectada outra vez.

## Comando /organizar

No Claude Code, `/organizar` lê as transcrições pendentes e guarda as ideias nos módulos. O script
é `scripts/organizar.mjs`; a chave fica no `.env.local` e o app guarda só a impressão digital dela.
Para trocar a chave, apague a linha `CHAVE_ORGANIZAR`, rode `node scripts/organizar.mjs ligar` e
autorize o link.
