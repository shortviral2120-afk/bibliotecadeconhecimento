# Biblioteca de Conhecimento

App pessoal que guarda transcrições e ideias por módulo.

Tudo fica no projeto da Vercel, em um Blob **privado** (aba Storage):

- `dados.json`: módulos, ideias e a ficha de cada transcrição.
- `transcricoes/<id>.txt`: o texto original de cada transcrição. O app mostra sem os horários.
- `resumos/<id>.json`: o resumo e o mapa mental.
- `automatico.json`: como acionar a tarefa do Claude que faz os resumos.
- `acesso.json`: senha embaralhada e códigos internos, criados pelo app no primeiro uso.

Não há variáveis para preencher: a Vercel cria as do Blob quando ele é conectado ao projeto.
Para trocar a senha, apague `acesso.json` no Blob, publique de novo e abra o app. A extensão
precisa ser conectada outra vez.

## Comando /organizar

No Claude Code, `/organizar` lê as transcrições sem resumo e guarda o resumo e o mapa mental. O script
é `scripts/organizar.mjs`; a chave fica no `.env.local` e o app guarda só a impressão digital dela.
Para trocar a chave, apague a linha `CHAVE_ORGANIZAR`, rode `node scripts/organizar.mjs ligar` e
autorize o link.

## Resumo automático

A cada transcrição enviada, o app aciona uma tarefa na nuvem do Claude (claude.ai/code/routines), que
usa a assinatura da pessoa. As instruções da tarefa são uma cópia de `scripts/tarefa-na-nuvem.md`; se
mudar uma, mude a outra e também o comando `/organizar`. O aviso leva um código que vale 6 horas e só
serve para aquela transcrição. Para trocar o código de ligação, gere outro no gatilho "API" da tarefa e
cole em `/automatico?tarefa=<id da tarefa>`.
