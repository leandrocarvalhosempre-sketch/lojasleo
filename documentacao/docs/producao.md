# Colocando a loja no ar

## Hospedagem na Vercel
A Vercel não mantém os arquivos locais das funções entre execuções. Este projeto usa PostgreSQL (Neon) para os dados e Vercel Blob para fotos e vídeos quando hospedado lá.

1. Importe o repositório na Vercel e deixe a **Root Directory** como a raiz do projeto. O `vercel.json` já configura a instalação, o build de arquivos estáticos e a função da API.
2. Crie um banco PostgreSQL no Neon e um armazenamento **Vercel Blob**. Vincule o Blob ao projeto ou configure `BLOB_READ_WRITE_TOKEN`.
3. Configure estas variáveis no painel Vercel, nos ambientes **Production** e **Preview** conforme necessário:
   - `AMBIENTE=producao`
   - `DB_CLIENT=postgres`
   - `DATABASE_URL` com a URL PostgreSQL do Neon
   - `JWT_SEGREDO` com um segredo forte e aleatório
   - `ADMIN_EMAIL` e `ADMIN_SENHA`
   - `BLOB_READ_WRITE_TOKEN` (criado pelo armazenamento Blob)
   - `URL_SITE` com a URL HTTPS pública do site
   - `CONFIAR_PROXY=1`
   - `SMTP_HOST`, `SMTP_PORTA`, `SMTP_USUARIO`, `SMTP_SENHA` e `EMAIL_REMETENTE` para enviar e-mails
4. Faça o deploy e teste `/api/saude`, cadastro/confirmação de e-mail e upload de uma imagem de produto.

O deploy **não migra automaticamente** o banco SQLite local. A aplicação na Vercel começa com um banco PostgreSQL novo; transfira os produtos, usuários e pedidos que precisar preservar antes de abrir a loja. Não configure SQLite como banco de produção na Vercel.

## 1. Onde hospedar
Qualquer lugar que rode **Node.js 22+** e tenha **disco permanente** (o SQLite e as fotos ficam em arquivos):
um VPS (Hostinger, DigitalOcean, Contabo...) ou uma plataforma como Render/Railway **com disco persistente**.
Sem disco permanente, os pedidos e as fotos somem a cada reinício.
Rode **uma única cópia** do servidor (SQLite não é feito para várias cópias ao mesmo tempo).

## 2. HTTPS é obrigatório
Para vender, o site precisa abrir com `https://`. Hospedagens modernas e o Caddy/Nginx + Let's Encrypt fazem isso de graça.
O Node recebe o tráfego por trás desse "proxy": ligue `CONFIAR_PROXY=1` para os limites de tentativas verem o IP real do visitante.

## 3. Arquivo `backend/.env` de produção
```
AMBIENTE=producao
URL_SITE=https://www.seusite.com.br
CONFIAR_PROXY=1
JWT_SEGREDO=<texto longo e aleatório, só seu>
ADMIN_EMAIL=...        ADMIN_SENHA=...    (senha forte)
SMTP_HOST=... SMTP_PORTA=587 SMTP_USUARIO=... SMTP_SENHA=... EMAIL_REMETENTE="LojasLeo" <contato@seusite.com.br>
```
- Em `producao` o servidor **exige** `JWT_SEGREDO`, liga o HSTS e **nunca** devolve links de teste nas respostas.
- **Nunca** coloque o `.env` no GitHub (o `.gitignore` já bloqueia) nem envie para ninguém.
- Sem SMTP em produção, o cadastro funciona mas o cliente **não recebe** o e-mail de confirmação: configure o e-mail antes de abrir a loja.

## 4. Backup automático
`npm run backup` guarda o banco e as fotos em `backend/backups/` (os 14 mais recentes). **Agende** e copie para outro lugar (nuvem, HD externo).
- **Windows:** Agendador de Tarefas → nova tarefa diária → ação "Iniciar um programa": `cmd` com argumentos `/c cd /d C:\caminho\da\loja && npm run backup`.
- **Linux:** `crontab -e` e a linha `0 3 * * * cd /caminho/da/loja && npm run backup` (todo dia às 3h).
Teste a restauração pelo menos uma vez: copie `leoagents.sqlite` do backup para `backend/database/` (com o servidor parado).

## 5. Antes de abrir a loja (lista)
- [ ] `AMBIENTE=producao`, `JWT_SEGREDO` forte, senha de admin forte.
- [ ] E-mail (SMTP) funcionando: faça um cadastro de teste e confira se o e-mail chega (veja o spam).
- [ ] Painel → Configurações preenchido (WhatsApp, endereço, horário, frete, dados da empresa).
- [ ] Termos, Privacidade e Trocas **revisados por contador/advogado**.
- [ ] Backup agendado e restauração testada.
- [ ] Um pedido de teste de ponta a ponta (cadastro → pedido → você confirma pagamento → envia → cliente vê o rastreio).
- [ ] MEI/CNPJ regularizado e a forma de receber definida (veja `pagamentos.md`).
- [ ] Rodar `npm test` na máquina de desenvolvimento antes de cada atualização.

## 6. Atualizando o sistema
Pare o servidor, **faça um backup**, troque os arquivos (sem apagar `.env`, `backend/database/` e `backend/uploads/`), rode `npm run instalar` e ligue de novo.
As tabelas novas são criadas sozinhas.

## 7. Limites conhecidos
- O login fica no navegador (`localStorage`); a política de segurança do site (CSP) reduz o risco, e os logins expiram (`JWT_EXPIRACAO`, padrão 1 dia).
- Trocar a senha não derruba logins antigos; eles expiram sozinhos.
- Os limites de tentativas ficam na memória do servidor (zeram ao reiniciar).
