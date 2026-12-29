# Biblioteca de Conhecimento

App pessoal que guarda transcrições e ideias por módulo.

Tudo fica no projeto da Vercel, em um Blob **privado** (aba Storage):

- `dados.json`: módulos, ideias e a ficha de cada transcrição.
- `transcricoes/<id>.txt`: o texto de cada transcrição.

As variáveis de ambiente estão explicadas no `.env.example`. A Vercel cria as do Blob
quando ele é conectado ao projeto.
