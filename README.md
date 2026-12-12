# LojasLeo

Loja virtual completa, feita em **Node.js + Express + SQLite** no servidor e **HTML, CSS e JavaScript puro + Bootstrap 5** nas telas.
Visual preto e dourado, pensado para ser fácil de entender e de mudar (cada arquivo cuida de uma coisa só, com comentários em português).

## O que já funciona

**Para o cliente**
- Cadastro com **confirmação de e-mail**, login, "esqueci minha senha", perfil (trocar nome e senha, excluir a conta).
- Vitrine com **busca, categorias e ordenação**; página do produto com **até 5 fotos e 1 vídeo**.
- **Carrinho**, finalização do pedido com **entrega (com frete) ou retirada na loja**, acompanhamento em "Meus pedidos" (com código de rastreio) e cancelamento antes do pagamento.
- **Mensagens com a loja dentro do site** (conversa com respostas), com aviso de resposta nova.
- Páginas de Termos de Uso, Política de Privacidade (LGPD) e Trocas e Devoluções.

**Para você (administrador)**
- Painel com: Resumo, Produtos (fotos, vídeo, estoque, categoria), Pedidos (confirmar pagamento, enviar, entregar, cancelar), Mensagens, Clientes, **Relatórios** (vendas, mais vendidos, CSV para Excel, impressão/PDF) e **Configurações** (WhatsApp, frete, retirada, dados da empresa, aviso no topo da loja).
- **E-mails automáticos**: novo pedido, mudança de status, mensagens e respostas.
- **Backup** do banco e das fotos com um comando.

**Ainda não existe:** pagamento online (hoje o pagamento é combinado com o cliente e você marca o pedido como "pago"; veja `documentacao/docs/pagamentos.md`).

## Como instalar e rodar (passo a passo)

Você precisa do **Node.js 22 ou mais novo** (https://nodejs.org).

1. Abra um terminal **na pasta do projeto** (a que tem este README) e instale as dependências:
   ```
   npm run instalar
   ```
2. Crie o arquivo de configuração copiando o modelo:
   - Windows: `copy backend\.env.example backend\.env`
   - Mac/Linux: `cp backend/.env.example backend/.env`
3. Abra o arquivo **`backend/.env`** e preencha, no mínimo:
   - `JWT_SEGREDO`: um texto longo e aleatório. Para gerar um: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   - `ADMIN_EMAIL` e `ADMIN_SENHA`: o **seu** login de administrador (senha com 8+ caracteres). A conta é criada sozinha ao ligar o servidor.
4. Ligue o sistema:
   ```
   npm start
   ```
5. Abra **http://localhost:3000** no navegador. Para entrar no painel, use o botão **Entrar** com o e-mail e a senha do administrador.

Pronto! Na primeira vez, vá em **Painel → Configurações** (WhatsApp, frete, dados da empresa) e depois em **Produtos**.

> Se a porta 3000 estiver ocupada, mude `PORTA` no `.env`.

### E-mails (confirmação de cadastro e avisos)
O envio real depende de configurar SMTP no `backend/.env`; os campos vêm vazios por padrão e, sem eles, **nenhum e-mail chega**. Para Gmail, ative a verificação em duas etapas e gere uma **senha de app**; use `smtp.gmail.com`, porta `587`, seu endereço Gmail e essa senha (não a senha normal). O remetente deve ser autorizado pelo provedor. Também atualize `URL_SITE` para o endereço público do site.

Preencha `SMTP_HOST`, `SMTP_PORTA`, `SMTP_USUARIO`, `SMTP_SENHA` e `EMAIL_REMETENTE` no `.env` e reinicie o servidor. Em hospedagem, defina as mesmas variáveis no painel da hospedagem. A tela de cadastro agora informa quando a tentativa de envio falha; consulte o log do servidor para o motivo SMTP. Depois de corrigir a configuração, o cliente pode reenviar o link pela tela de login.

## Comandos úteis

| Comando | O que faz |
|---|---|
| `npm start` | Liga o sistema |
| `npm run dev` | Liga e reinicia sozinho quando você muda um arquivo |
| `npm run build` | Prepara os arquivos estáticos e o upload Blob para a Vercel |
| `npm test` | Roda os testes automáticos (usam um banco temporário, não mexem nos seus dados) |
| `npm run backup` | Copia o banco e as fotos/vídeos para `backend/backups/` (guarda os 14 mais recentes) |

## Mapa das pastas

```
LojasLeo/
├── README.md                 este arquivo
├── package.json              atalhos de comandos (a instalação de verdade fica em backend/)
├── frontend/                 o que o navegador mostra
│   ├── html/                 as páginas (só estrutura)
│   ├── css/estilo.css        todas as cores e estilos (variáveis --leo-... no topo)
│   ├── js/                   a lógica de cada página
│   └── images/               logo e ícone
├── backend/                  o servidor
│   ├── server.js             liga o banco e o servidor
│   ├── app.js                monta o Express (segurança, rotas, arquivos)
│   ├── config/               leitura do .env
│   ├── routes/               "endereço da API → função do controller"
│   ├── controllers/          recebem o pedido e devolvem a resposta
│   ├── services/             as regras de negócio (preço, estoque, frete, e-mails...)
│   ├── models/               o único lugar que conversa com o banco (SQL)
│   ├── database/             conexão, criação e evolução das tabelas
│   ├── middleware/           login, permissões, limite de tentativas, segurança
│   ├── utils/                funções pequenas (validação, CSV, tokens...)
│   ├── scripts/backup.js     backup
│   ├── tests/                testes automáticos
│   └── uploads/              fotos e vídeos dos produtos (não vai para o Git)
└── documentacao/
    ├── api/api.md            lista de todos os endereços da API
    └── docs/                 guias: estrutura, produção, pagamentos
```

Como as camadas conversam (um pedido, por exemplo): `rota → controller → service → model → banco`.
Detalhes em `documentacao/docs/estrutura.md`.

## Mudar a cara da loja
- **Cores:** variáveis `--leo-ouro`, `--leo-preto`... no começo de `frontend/css/estilo.css`.
- **Logo:** troque os arquivos de `frontend/images/` (`logo.jpg`, `logo-pequeno.jpg`, `favicon.png`).
- **Nome "LojasLeo":** aparece nos arquivos de `frontend/html/`; use "localizar e substituir em todos os arquivos" do VS Code.
- **WhatsApp, frete, endereço, aviso, dados da empresa:** não precisa mexer em código, é em **Painel → Configurações**.

## Segurança em resumo
- Senhas guardadas com hash (bcrypt); login por token (JWT); o admin só existe pelo `.env` (o cadastro público nunca cria admin).
- O **preço e o frete são sempre calculados no servidor**; o estoque é conferido na hora do pedido.
- Limites de tentativas por IP, cabeçalhos de segurança (CSP, nosniff, anti-iframe), textos exibidos sempre como texto (nada executa código digitado por clientes), CSV protegido contra fórmulas.
- Pontos de atenção: o login fica no navegador (`localStorage`), por isso a política de segurança bloqueia scripts de terceiros; trocar a senha não encerra logins antigos (eles expiram em 1 dia, `JWT_EXPIRACAO`).

## Dúvidas comuns
- **Esqueci a senha do admin:** com `AMBIENTE=desenvolvimento` e sem e-mail configurado, use "Esqueci minha senha" na tela de login: o link aparece na tela.
  Com e-mail configurado, o link chega no e-mail do admin.
- **Quero apagar tudo e recomeçar:** pare o servidor e apague `backend/database/leoagents.sqlite` (e a pasta `backend/uploads/`).
- **Colocar no ar:** leia `documentacao/docs/producao.md`.

> As páginas de Termos, Privacidade e Trocas são **modelos genéricos**. Antes de vender de verdade, peça a um contador ou advogado para revisá-las.
