# Editor do portfólio (Keystatic)

O editor fica em `seudominio/keystatic`. Lá você edita:

- **Home**: ordem das seções, projetos em destaque, lista de projetos, colagem do topo, selo "Available for work".
- **Site e Sobre**: nome, email, links, currículo, texto do Sobre, experiência, formação, stack, textos do Google.
- **Projetos**: cada projeto e o seu case study.
- **Artigos**: os seus textos, em inglês, português ou nos dois.

Todo texto tem uma versão **English** e uma **Português**. Se uma ficar vazia, o site usa a outra.

## No dia a dia

1. Abra `seudominio/keystatic` e entre com o Google (Cloudflare) e depois com o GitHub.
2. Edite e clique em **Save**. O Keystatic faz o commit na `main` e a Vercel publica em 1 a 2 minutos.
3. Marque **Rascunho** para salvar sem publicar. Rascunhos só aparecem quando você roda o site no seu computador (`npm run dev`).

Para editar localmente, sem login: `npm run dev` e abra `http://localhost:3000/keystatic`.
Nesse modo, as mudanças ficam nos arquivos da sua máquina e você faz o commit quando quiser.

---

## Configuração (uma vez só)

### 1. Criar o GitHub App

O editor publica fazendo commits no repositório `gusata/Portifolio`. Para isso, ele precisa de um GitHub App.

1. No terminal, na pasta do projeto, rode:
   ```bash
   NEXT_PUBLIC_KEYSTATIC_STORAGE=github npm run dev
   ```
   (no PowerShell: `$env:NEXT_PUBLIC_KEYSTATIC_STORAGE="github"; npm run dev`)
2. Abra `http://localhost:3000/keystatic`. Vai aparecer uma tela para criar o GitHub App. Dê um nome (ex: `portfolio-editor-gustavo`) e confirme no GitHub.
3. O Keystatic cria um arquivo `.env` com 4 variáveis. Ele **não** vai para o git (está no `.gitignore`). Não compartilhe esse arquivo.
4. No GitHub, abra **Settings → Developer settings → GitHub Apps → (seu app) → General** e, em **Callback URL**, adicione:
   ```
   https://SEUDOMINIO/api/keystatic/github/oauth/callback
   ```
   Mantenha também a de `localhost`.
5. Na mesma página, vá em **Install App** e instale no repositório `gusata/Portifolio` (só nele).

### 2. Variáveis na Vercel

Na Vercel, abra **Project → Settings → Environment Variables** e adicione as 4 variáveis do `.env`, marcando **Production**:

- `KEYSTATIC_GITHUB_CLIENT_ID`
- `KEYSTATIC_GITHUB_CLIENT_SECRET`
- `KEYSTATIC_SECRET`
- `NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`

Depois, faça um **Redeploy**. Sem essas variáveis o site continua funcionando normalmente, só o editor online fica desligado.

### 3. Login com Google na frente do editor (Cloudflare Access)

Assim, só a sua conta do Google consegue sequer abrir o editor.

**Antes:** em Cloudflare → seu domínio → **SSL/TLS → Overview**, o modo deve ser **Full (strict)**. Com a Vercel atrás da nuvem laranja, outros modos podem causar loop de redirecionamento.

1. No painel da Cloudflare, abra **Zero Trust**. Na primeira vez, escolha um nome de equipe (ex: `gustavo`) e o plano **Free**.
2. **Conectar o Google:** em **Settings → Authentication → Login methods → Add new → Google**.
   - A Cloudflare mostra o passo a passo. Em resumo, no [Google Cloud Console](https://console.cloud.google.com/apis/credentials):
     crie um projeto → **Create credentials → OAuth client ID** → tipo **Web application**.
   - Em **Authorized JavaScript origins**: `https://SEUTIME.cloudflareaccess.com`
   - Em **Authorized redirect URIs**: `https://SEUTIME.cloudflareaccess.com/cdn-cgi/access/callback`
   - Copie o **Client ID** e o **Client secret** para a Cloudflare e clique em **Test**.
   - Alternativa mais simples: o método **One-time PIN**, em que a Cloudflare manda um código para o seu email. Não precisa de Google Cloud.
3. **Proteger o editor:** em **Access → Applications → Add an application → Self-hosted**.
   - Nome: `Editor do portfólio`
   - Duração da sessão: `1 month` (para não pedir login toda hora)
   - Domínios (adicione os dois):
     - `SEUDOMINIO`, caminho `keystatic`
     - `SEUDOMINIO`, caminho `api/keystatic`
   - Login methods: só **Google**.
4. **Regra de acesso:** crie uma policy:
   - Action: **Allow**
   - Include → **Emails** → `gustavosgaleazzi@gmail.com`
5. Teste numa janela anônima: `SEUDOMINIO/keystatic` deve pedir o Google, e qualquer outra conta deve ser recusada.

## Onde as coisas ficam

- `keystatic.config.ts`: os campos do editor.
- `content/`: o conteúdo (YAML e `.mdoc`), escrito pelo editor.
- `public/assets/`: imagens enviadas pelo editor.
- `public/files/`: currículo em PDF.
