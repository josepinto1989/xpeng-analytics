# XPENG Analytics · Staging público

[Experimentar no GitHub Pages](https://josepinto1989.github.io/xpeng-analytics-staging/) · [Código público](https://github.com/josepinto1989/xpeng-analytics-staging) · [Publicações](https://github.com/josepinto1989/xpeng-analytics-staging/actions/workflows/pages.yml)

A partir de 15/12/2026, o staging volta ao endereço original por decisão do proprietário. Esta configuração substitui as instruções de alojamento anteriores dos relatórios de auditoria.

## Dados locais

O staging e a [versão estável](https://josepinto1989.github.io/xpeng-analytics/) partilham a origem do navegador. A separação é feita pela aplicação. O staging usa a base IndexedDB `staging.xpeng-analytics-local` e o prefixo `staging.` nas preferências. O mesmo se aplica à [recuperação](https://josepinto1989.github.io/xpeng-analytics-staging/recovery.html). A produção mantém os nomes originais. A proteção não equivale a uma fronteira de segurança entre domínios. Limpar os dados deste domínio pode afetar ambos os ambientes.

Antes de fechar separadores de versões anteriores, exporta as sessões abertas. Abre uma cópia do teu histórico. Se precisares de isolamento total, usa um perfil de navegador separado.

## Publicação reproduzível

O [workflow de Pages](../.github/workflows/pages.yml) aceita apenas main no repositório público de staging. Corre os testes, compila com VITE_RELEASE_CHANNEL=staging e VITE_GOOGLE_CLIENT_ID vazio, verifica a ausência de cliente OAuth e restringe os recursos da página. Publica apenas web/dist. A produção tem repositório próprio.

Para reproduzir o build na raiz do repositório, usa Node 22 e pnpm 11.25.0, com as duas variáveis acima.

```sh
pnpm install --dir web --frozen-lockfile
pnpm --dir web build
node web/scripts/prepare-staging.mjs web/dist
```

Para reverter, publica uma revisão de staging validada com a mesma separação de dados ou um aviso estático sem scripts. Nunca reponhas a RC2 neste endereço.
