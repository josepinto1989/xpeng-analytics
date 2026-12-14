# XPENG Analytics 3.0.0-rc.4 · Parecer de lançamento

**CONDITIONAL GO para validação manual. Publicação suspensa.** A correção eliminou os três envios indevidos no simulador. O acesso real com `drive.file`, as contas A/B e os equipamentos físicos continuam por validar. Não há evidência de incidente real.

- Candidato `304065a61ebe2bfbdc78f527b8840fa8c96d5e18`, árvore web `ac4ee7958ee5a3dde597df2b9acdff0bdfa498ab`, branch `codex/drive-privacy-rc4`. Base RC3 `adbd70706fca644833fe97d5e08d433d27c70442` intacta.
- [Resultados](evidence/rc4-results.json) · [SHA-256 dos quatro pacotes](evidence/rc4-builds.json) · [Guia manual e OAuth](RC4_MANUAL.md) · [Staging](../STAGING.md) · [Publicação e recuperação](RC4_RELEASE_PLAN.md).

## P0-02 · Destino privado

Com a mesma conta A, autorização anterior à partilha e os mesmos ficheiros sintéticos, o transporte em memória registou os seguintes bytes de conteúdo.

| Destino | Histórico | ZIP RAW | GPX |
|---|---:|---:|---:|
| RC3 após partilha | 41 095 | 99 299 | 3 342 |
| RC4 após partilha | 0 | 0 | 0 |
| RC4 novamente privada e autorizada | 41 095 | 99 299 | 3 342 |

O [controlo central](../../web/src/drive-privacy.js) valida identidade, titular único, IDs e hierarquia em O meu disco, permissões efetivas das pastas e ficheiros geridos visíveis. Recusa leituras inconclusivas, atalhos, discos partilhados e outros destinatários. A [API de permissões](https://developers.google.com/workspace/drive/api/reference/rest/v3/permissions/list) admite `drive.file`. As [permissões](https://developers.google.com/workspace/drive/api/reference/rest/v3/permissions) podem ser [herdadas](https://developers.google.com/workspace/drive/api/guides/manage-sharing). A [lista incorporada no ficheiro](https://developers.google.com/workspace/drive/api/reference/rest/v3/files) é usada quando disponível. As listas paginadas são percorridas integralmente.

Os [testes permanentes](../../web/scripts/test-drive-privacy.mjs) verificaram **22 cenários negativos × 3 tipos de ficheiro**, zero pedidos de escrita, opções suspensas e cópia anterior legível. Incluem acessos diretos e herdados, links, grupos, domínio, ficheiro partilhado individualmente, mudanças de pasta, resposta incompleta, páginas adicionais, 403 e falha de rede. Também passaram 401, expiração, mudança de conta, concorrência e resposta atrasada. No Chrome, o aviso de suspensão apareceu em PT e EN. Depois de repor a privacidade foi possível guardar de novo.

**Janela residual.** Há verificações antes da criação da sessão, de cada bloco, de retomas e após conclusão. Uma alteração após abrir a sessão bloqueou o conteúdo, embora já tivessem seguido metadados. A partilha após o primeiro bloco de 8 MiB impediu o bloco seguinte e a retoma. A verificação final detetou uma partilha após a entrega dos 41 095 bytes. A API não torna a leitura das permissões e a escrita atómicas. Não se recuperam bytes já entregues nem se impedem partilhas futuras. A aplicação não altera acessos, move ou elimina cópias para resolver um bloqueio.

**Custo e compatibilidade.** As consultas adicionais aumentam a latência e consomem quota da API. Uma versão visível partilhada, pasta duplicada, deslocada ou em falta pode bloquear o conjunto mesmo com outras cópias privadas. A pesquisa depende do que a Google torna visível ao cliente e pode demorar a refletir alterações. Confirmar no teste real a consulta da raiz, campos de titular, partilha e permissões, pastas existentes e primeira criação. Se o âmbito limitado não permitir verificar um destino privado, manter a suspensão e usar exportação local. Não promover com Drive sem o teste positivo.

## Restantes regressões

- **P0-01 validado localmente.** Abertura da base 2.8, conflito, reinício, preferências e eliminação no staging sem alterar o histórico de produção. Staging com política de recursos locais e sem ID OAuth. A origem independente ainda não foi criada.
- **P0-03 validado localmente.** Resgate autónomo das duas versões, metadados, GPS, grupos, gráfico e registo RAW. Reabertura e exportação noutra origem. Regravar em 2.8 continua a perder XOS. O controlo negativo usou uma cópia sintética.
- **Integração.** Três envios XOS, um restauro e zero reenvios. As 12 linhas coincidiram após reinício. Separadores A/B sem escritas tardias. Passaram os 43 scripts JS, modo Simples, quatro testes Python, builds e verificação da árvore pública. Sete P1 cobertos por veículo, calendário, corrente, tarifa, duração, WebKit Windows e CRC. Route Planner e histórico v8 passaram. Os avisos globais preexistentes de conflito e veículo ainda podem exibir chaves de tradução. Verificar em W2/W4.
- **Pacotes locais** em `tmp/rc4`. Produção e staging com 64 ficheiros cada, resgate com três e aviso estático com dois. Todas as entradas comparadas após compressão. [Arranque local](../../tmp/rc4-validacao-local/Iniciar.cmd) verificado com ID fictício, portas distintas e recusa do projeto de produção. Nenhum login Google ou deployment.

## Condições pendentes por ordem

1. Executar W1–W4 no Windows e configurar projeto e cliente OAuth de testes na porta 4175. Executar D1–D6, em especial D5 com partilha real A/B e remoção manual. Guardar o resultado sem identificadores pessoais.
2. Após autorização, retirar a RC2 com o aviso, criar a organização distinta, configurar Pages e autorizar o staging. Confirmar origem, manifesto, Drive desligado e ausência de pedidos externos, incluindo mapas.
3. Executar Android e Safari em iPhone ou iPad. Safari macOS é complementar. Registar o que não foi possível observar. Qualquer exposição, corrupção ou falha da escrita privada mantém o bloqueio.
4. Conferir cliente de produção, versão, pacotes e resgate. Exigir aprovação específica antes de atualizar `main`. Sem hotfix 2.8.1.
