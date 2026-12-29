# Biblioteca de Conhecimento

App pessoal que guarda transcrições e ideias por módulo.

Tudo fica no projeto da Vercel, em um Blob **privado** (aba Storage):

- `dados.json`: módulos, ideias e a ficha de cada transcrição.
- `transcricoes/<id>.txt`: o texto de cada transcrição.

- `acesso.json`: senha embaralhada e códigos internos, criados pelo app no primeiro uso.

Não há variáveis para preencher: a Vercel cria as do Blob quando ele é conectado ao projeto.
Para trocar a senha, apague `acesso.json` no Blob, publique de novo e abra o app. A extensão
precisa ser conectada outra vez.
