# Auditoria técnica · XPENG Analytics 3.0

## Baseline e isolamento

A referência é `9c73eab` (`3.0.0-beta.19`, *Add battery lifetime, XOS, charging and ownership insights*), observada na antiga branch de trabalho `codex/phase-18-public-beta` e em `staging/main` no clone local. `origin/main` apontava para `c1a8d4e` no clone local, com a documentação da 2.8.0. Estes são apontadores locais, sujeitos a atualização no remoto. A branch `main` local ainda apontava para `75dc946` (1.5.1) e não é uma baseline válida para este trabalho.

No início, `Dashboard.jsx`, `i18n.js` e `styles.css` tinham uma revisão visual anterior ainda por gravar no Git (`+62 / −8` linhas). Também existiam capturas, materiais Reddit e um perfil de browser fora do índice Git. A baseline de medidas e inventário usa o commit, e o trabalho local anterior deve permanecer recuperável e fora da comparação. Os protótipos são isolados da aplicação principal. A fotografia do Git é registada sem avaliar os conteúdos pessoais ou não rastreados. Não foi encontrado `AGENTS.md` no repositório ou na pasta XPENG imediatamente superior.

| Área | Código e comportamento na baseline | Implicação para o redesign |
|---|---|---|
| Entrada, Worker e estado de sessão | `App.jsx` gere a fila de importação, estado da sessão, persistência, backups, erros e snapshots. Usa `Worker` nativo e fallback separado para alguns históricos antigos. | Manter a fronteira `App → snapshot/ações → UI`. Uma troca de layout não deve reabrir o Worker, perder uma fila nem redefinir a sessão. |
| Processamento e exportações | `engine/native-engine.js` reconhece famílias de CSV, lê ZIP por blocos, valida sinais, integra energia, combina registos e prepara snapshots por mês. Usa blocos menores em mobile. `worker.js` serializa as operações. | Manter parsing, sincronização e agregações no Worker. Medir importação e tarefas longas antes de deslocar trabalho para renderização. |
| Histórico longo | O formato nativo atual é v8. Os meses têm resumo e payload comprimido. O dashboard recebe agregados e pede telemetria, curvas antigas ou exposição quando necessário. O Worker limita a cache de snapshots detalhados. | Preservar carregamento diferido, erro e cancelamento. Trocar de ecrã não deve exigir descodificação integral. O estado vazio de um gráfico não pode representar um pedido ainda em curso. |
| Navegação e filtros | `Dashboard.jsx`, `dashboard-preferences.js` e `global-search.js` ligam secções, filtros de período, seleção de viagem/carga/gráfico, histórico e atalhos. Mobile combina navegação Simples própria com seleção de secção Avançada. | Extrair um catálogo único de destinos para navegação, pesquisa, tutorial e atalhos. Preservar foco após fechar, rota e filtros ao alternar de modo, além do regresso à posição na lista. |
| Simples | `SimpleDashboard.jsx`, `simple-dashboard-model.js` e `simple-dashboard.css` compõem cinco áreas. Partilham o snapshot e recebem gráficos, relatório, dados e configuração do Dashboard. | Separar apresentação de composição. Usar testes com os mesmos dados, intervalo e unidades para garantir que Simples e Avançado mostram a mesma métrica onde ela existe nos dois. |
| Avançado e ferramentas | `Dashboard.jsx` também contém ícones, métricas, gráficos, painel de definições, pesquisa, mapa, editores e página de dados. `PersonalEvPanels.jsx` concentra as análises G–K. Replay e My Charts são blocos diferidos. | Dividir gradualmente por espaço de trabalho. O primeiro corte útil é a estrutura de navegação, os componentes de exibição e os pontos de entrada alargados. Evitar duplicar componentes e recomputar o mesmo indicador. |
| Sinais e regras | `dashboard-metrics.js`, `charging-lab.js`, `charging-calculator.js`, `range-simulator.js`, `personal-ev-analytics.js`, `route-intelligence.js`, módulos de qualidade e bateria calculam métricas e limites. | Fixar o contrato, unidade e significado de cada valor antes de ajustar rótulo, série ou agregação. Não trocar `null` por zero nem suprimir metadados de estimativa ou cobertura. |
| Localização | `i18n.js` e `simple-copy.js` mantêm PT-PT e EN. `units.js` e preferências tratam distância, consumo, velocidade, temperatura e pressão de pneus independente em bar/psi. | Componentes partilhados aceitam tradutor, locale e unidade. Validar nomes longos, números de várias ordens de grandeza e formatação dos mesmos valores nos dois modos. |
| Estilos | `styles.css` acumula base, regras de áreas e gerações visuais sobrepostas, incluindo exceções para temas e ecrãs estreitos. `simple-dashboard.css` compõe a camada Simples. | Medir cascata e alcance antes de extrair. Introduzir tokens e componentes em fatias e remover regras antigas só após validação visual e funcional do destino correspondente. |
| Mapas e séries | Leaflet desenha o percurso e pede mosaicos. GPS é importado e alinhado localmente, com apoio de ficheiros GPX e CSV. Recharts cruza eixos, hover, cursor, máscara de janela e ponto GPS. Existem amostragem e montagem diferida. | Validar que mapa, elevação e vários gráficos continuam a indicar o mesmo instante. Manter a alternativa de percurso sem GPS e verificar toque, teclado e zoom. |
| Armazenamento e fronteiras | IndexedDB é opcional. Há cache de originais durante a sessão, um backup pessoal Drive com `drive.file`, RAW e GPS com permissões distintas, registos e preferências locais. | Manter consentimento, estados de progresso e recuperação, política de retenção e limites das comunicações existentes. Não usar dados reais em fixtures, capturas, protótipos ou CI. |

## Dimensões e manutenção

Medidas exatas dos blobs em `9c73eab`, obtidas com `git ls-tree -l`. Finais de linha CRLF podem aumentar o tamanho observado no disco Windows.

| Ficheiro | Bytes |
|---|---:|
| `App.jsx` | 69 892 |
| `Dashboard.jsx` | 276 898 |
| `SimpleDashboard.jsx` | 21 663 |
| `PersonalEvPanels.jsx` | 15 741 |
| `styles.css` | 229 554 |
| `simple-dashboard.css` | 6 432 |
| `simple-dashboard-model.js` | 3 182 |
| `i18n.js` | 187 421 |
| `dashboard-metrics.js` | 2 782 |

O problema estrutural está nas múltiplas responsabilidades de `Dashboard.jsx` e nas regras visuais sobrepostas de `styles.css`. É difícil prever os efeitos de alterar um painel, separar ações de exploração e distinguir estilos herdados de regras efetivas de página. Existem fronteiras úteis a manter como `PersonalEvPanels`, `Replay`, `MyCharts`, `SimpleDashboard` e os módulos analíticos. Uma reescrita perderia esses pontos de validação e aumentaria o risco em relatórios, sincronização de gráficos e históricos longos.

## Compatibilidade e pontos de atenção

- O processamento nativo anuncia versões 3–8 em `history-version.js`. A leitura v3–v6 reconhece históricos nativos antigos e v7–v8 já usam a via segmentada. A aplicação possui em separado um Worker legado para históricos não nativos. O teste de runtime antigo verifica a escrita e reabertura v2. A cobertura de cada variante histórica real não é demonstrada por essa única amostra sintética.
- Os dados podem conter versões diferentes do próprio resumo analítico. Consumo estável e exposição térmica têm recuperação mensal nos históricos compatíveis. Uma UI deve distinguir carregamento de detalhe, ausência de sinal e resultado indisponível por filtro.
- O cabeçalho, o seletor de secção móvel, a pesquisa e a mudança de modo partilham estados, mas a divisão de responsabilidades é implícita. Na baseline existe pesquisa por registo, data, página e configurações com `Ctrl/Cmd+K` e `/`. O índice deve acompanhar novos destinos sem inventar uma rota para cada painel.
- Há alternância por tablist e atalhos de pesquisa. O código abre diálogos por diversos padrões e alguns gráficos reconhecem hover com informação específica. Navegação por setas nos separadores, ordem de foco, restauro ao fechar, equivalente por toque/teclado em tooltips e anúncio de estados requerem inspeção própria. Uma captura visual não prova conformidade WCAG.
- Algumas páginas calculam séries e tabelas de forma síncrona ao renderizar. O total de módulos importados e a quantidade de DOM visível são pontos a medir em telemóvel. `content-visibility`, amostragem de séries, cache mensal e importações diferidas já existem. Não há nesta auditoria um limite de memória ou tempo que possa ser generalizado a históricos reais.
- O relatório de uso e o relatório de bateria são ações diferentes. O PDF de rotas pode incluir uma representação local quando solicitado. Uma versão do veículo, uma discriminação estimada e uma leitura do BMS não devem ser apresentadas como equivalentes.
- Inspecionar caminhos vazios e negativos ligados a período sem dados, carga ou destino inexistente, série incompleta, ficheiro ilegível, pedido interrompido, conta Drive desconectada, falta de espaço, moeda múltipla, arquivos e permissões. Os resultados sem suporte devem permanecer distintos das observações com valor zero.
- `README.md` descreve a versão estável 2.8.0 e liga ao roadmap. `docs/BETA_TESTING.md` contém instruções históricas de várias betas que divergem da estrutura atual, como a restrição de viagens GPS em Simples nas betas 7/8. O inventário usa o código do commit e a documentação como apoio. A divulgação 3.0 deve atualizar manuais depois da migração, a partir de destinos verificados.

## Dependências, execução e resultados

Versões declaradas no npm. React e React DOM 19.2.3, Recharts 3.8.1, Leaflet 1.9.4, `pdf-lib` 1.17.1, Pyodide 314.0.7 no fallback e Vite 8.1.6 para desenvolvimento e build. O lockfile usa pnpm 11.25.0. Os workflows instalam dependências com lockfile congelado. Esta auditoria de arquitetura não inclui um scan de advisories atualizado.

| Verificação de baseline | Resultado registado nesta intervenção |
|---|---|
| `pnpm test` | Passou. Inclui `test-phase18-insights.mjs` com os casos das fases posteriores e `test-phase20-intelligence.mjs`, além de testes de telemetria, histórico, GPX, tarifas, PDF, CSV e i18n. |
| `pnpm test:phase-a` | Passou. É independente do comando anterior e está nos workflows Quality e Pages. |
| `pnpm build` | Passou. Prepara recursos do fallback local e produz a aplicação estática. |
| `python -m unittest discover -s tests -v` | 4 testes aprovados. |
| `python scripts/audit_public_tree.py` | 192 ficheiros verificados. |
| `web/scripts/check-phase-a-browser.mjs` | Script separado que percorre estados Simples/Avançado e compara alguns ecrãs. Não pertence ao `pnpm test` normal. Os resultados novos de observação e browser constam da auditoria visual e do registo de progresso. |

Os mocks e fixtures verificam fluxos de Drive, mas não constituem validação de uma conta OAuth real. O public-tree audit ajuda a detetar ficheiros indevidos e não substitui aprovação manual de qualquer artefacto a publicar. A matriz lista os ensaios que a eventual implementação da 3.0 terá de executar após seleção do conceito.

[Inventário funcional](FUNCTIONAL_INVENTORY.md) · [Matriz de preservação](FEATURE_PRESERVATION_MATRIX.md) · [Arquitetura proposta](INFORMATION_ARCHITECTURE.md) · [Roadmap](../ROADMAP_3.0.md) · [Privacidade](../../PRIVACY.md)
