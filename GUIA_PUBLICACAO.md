# Central GR FOODS — guia de publicação (projeto NOVO e separado)

1. **GitHub**: crie o repositório `central` (privado). Extraia o ZIP e envie TODOS os arquivos (pastas `lib`, `netlify`, `public`, `tests`, `docs` e os arquivos soltos), igual foi feito com o `parceiros`.
2. **Netlify**: Add new project → Import from GitHub → repositório `central`. Nome sugerido: `grfoodscentral`. Build command vazio; publish `public` (já está no netlify.toml).
3. **Variáveis de ambiente** (Project configuration → Environment variables), mesmo valor nos 5 contextos ("Different value for each context"), secretas com escopos Builds, Functions e Runtime:
   - `ADMIN_EMAIL` = o e-mail do dono (o mesmo usado no Parceiros, se quiser)
   - `SETUP_TOKEN` = código NOVO, diferente do usado no Parceiros, com 32 ou mais caracteres (confira a contagem antes de colar)
   - `APP_ORIGIN` = endereço final, o endereço final do site, começando com https://
4. **Visitor access / Project visibility**: Public (Production e Deploy preview).
5. **Domínio** (provisório, uso interno: NÃO colocar link no site principal; a Central já bloqueia buscadores): Domain management → adicionar o subdomínio escolhido para a Central (o DNS já está na Netlify, ele cria o registro). Depois ajuste `APP_ORIGIN` se mudar.
6. **Deploy limpo** (Clear cache and deploy) e abra `https://SEU-ENDERECO/?setup=1` para ativar com o e-mail do dono e uma senha de 12 a 128 caracteres.
7. Recuperar senha: `/?recover=1` (usa o SETUP_TOKEN).

Observação: os nomes PADRAZO e OMINIFLUX aparecem só nesta Central privada, nunca no painel dos parceiros nem no site.
