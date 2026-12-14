# RC4 · Staging independente

**Preparação local. Nada foi publicado.** A produção mantém `https://josepinto1989.github.io/xpeng-analytics/`. Não usar outro caminho desse domínio para testar. O navegador separa os dados por [origem](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy).

## Criar o endereço só após autorização

1. No GitHub, abre a fotografia de perfil → **Settings → Organizations → New organization**. Escolhe **Free**, um nome diferente de `josepinto1989` e um contacto. Por exemplo, `xpeng-analytics-test`, se disponível. Confirma a [criação da organização](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/creating-a-new-organization-from-scratch). Não atives serviços pagos.
2. Na organização cria um repositório **público vazio**, com o nome exato `NOME.github.io`. O endereço será `https://NOME.github.io/`. Não configures domínio personalizado. Usa uma organização dedicada. Não copies históricos, pastas locais, configurações privadas ou credenciais.
3. Em **Settings → Actions → General**, permite GitHub Actions e as ações necessárias do workflow (`actions/*` e `pnpm/action-setup`). Mantém a permissão geral de leitura. Só o trabalho de publicação recebe `pages: write` e `id-token: write`.
4. Em **Settings → Secrets and variables → Actions → Variables → New repository variable**, cria `STAGING_REPOSITORY` com o valor literal `NOME/NOME.github.io`, substituindo NOME nas duas posições. Não cries `GOOGLE_CLIENT_ID`. Não registes esta origem na Google.
5. Depois de confirmar o commit e de autorizar a transferência do código público, coloca a árvore revista no novo repositório, em `main`. Confere o proprietário antes de enviar. Não alteres o remoto da produção. Seleciona **Settings → Pages → Build and deployment → Source → GitHub Actions**. Se a opção ainda não aparecer, confirma que existe a branch principal. [Instruções do GitHub](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Publicação controlada

Só com autorização específica, abre **Actions → Deploy GitHub Pages → Run workflow → main** no novo repositório. O [workflow](../.github/workflows/pages.yml) verifica o repositório, proprietário, branch e execução manual para staging. A qualidade pode correr em cada push. A produção original continua a publicar automaticamente ao atualizar main.

O build usa `base: "./"`, `VITE_RELEASE_CHANNEL=staging` e cliente Google vazio. `prepare-staging.mjs` recusa um identificador OAuth e limita os recursos da página à origem e dados locais. O fundo cartográfico remoto fica indisponível. Sem laboratório, analytics, telemetria da aplicação ou backend. [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) regista endereços IP para segurança. Usar repositório público e runner Linux normal no plano gratuito, sem extras pagos.

Confirma em perfil vazio o servidor distinto, a faixa **Staging**, versão, histórico vazio, Drive indisponível, ausência de pedidos externos ao abrir percursos e `/recovery.html`. Compara os ficheiros com o manifesto do build aprovado antes de distribuir o endereço. Se uma recompilação mudar os hashes, revê essa diferença. Para reverter, usa a última revisão aprovada deste canal ou um aviso estático. Não uses o pacote de produção.

## Retirar o staging antigo

1. Após aprovação, desativa o workflow de publicação antigo em **Actions** e cancela publicações pendentes. Não alteres o repositório de produção.
2. Em `josepinto1989/xpeng-analytics-staging` usa uma branch só com `index.html` e `404.html` do [aviso local](../tmp/rc4/retirement/). Em **Settings → Pages** seleciona a publicação a partir da raiz dessa branch. Verifica o caminho antigo e um endereço inexistente num perfil vazio. Não executar a aplicação antiga para testar.
3. O aviso não contém scripts, recursos externos, pedidos de login, redirecionamentos ou instruções de limpeza. Uma aba já aberta pode continuar a gravar. Pedir exportação das sessões abertas antes de fechar. Retirar ligações antigas e manter o aviso ou despublicar posteriormente. Nunca usar limpeza do domínio partilhado.
