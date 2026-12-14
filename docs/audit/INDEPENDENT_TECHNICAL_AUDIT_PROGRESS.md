# Auditoria técnica 3.0 · Diário de execução
## 14 dezembro 2026 · Leitura independente, antes dos pareceres
- Clone local isolado technical-audit, branch codex/independent-technical-audit-3. RC2 5a179936450a207e51922650d7cdef11da64b552. GitHub main coincide. Produção main c1a8d4e94630c985a7588d706d5a8552710da491. Quality e Pages concluídos com sucesso para ambos os SHA segundo o conector. Confirmar artefactos.
- React/Vite, App coordena estado e Worker nativo, caminho legacy separado. IndexedDB tem uma única entrada active e preferências globais. Duas páginas da mesma origem podem partilhar ambas. Confirmar por escrita sintética concorrente. Drive usa drive.file, GIS e preferências locais. Os mosaicos OSM podem indicar a zona visualizada.
- Curva por distância e critérios explícitos de viagens e km. curve-export.js exclui confiança baixa na referência e nas tabelas. Manter as restrições de validade de cada fornecedor.
- Existe ownership.softwareUpdates. O manifesto, o incremental e a reconstrução com histórico anterior já o transportam. Painel adiciona e elimina, sem edição. softwareImpact recebe só uma data e ignora atualizações vizinhas. O worker responde com ownership_updated, App troca snapshot e agenda gravação. Necessário reproduzir falha, inspecionar dados efetivamente consumidos e concorrência antes de alterar.
- Próximo passo • ler AGENTS e evidência anterior, preparar builds sintéticos. Retoma em PowerShell com Set-Location technical-audit e git status -sb. Sem publicação nem acesso a históricos do proprietário.

## 2 · Baselines e Route Planner
- Consultados AGENTS, Design System, UX, matriz, validação, roadmap, notas, workflows, privacidade, plano e auditoria no worktree 3.0-product-design, dossier docs/design da raiz e tmp/rc-compat. As cópias anteriores ficam intactas.
- Recompiladas RC2 e 2.8 offline a partir dos SHA. GET dos JS principais coincidiu byte a byte por SHA-256 com as builds locais. O mesmo cliente OAuth está em ambos. Testar duas páginas, gravação e rollback.
- Chrome 159 RC2 com histórico sintético e altitude conhecida. Antes, três campos vazios. Depois, 18,2 e duas tabelas válidas. Scripts de confiança, phase18 e i18n passaram. Commit f9335efd299572b42c40acbce4377e65470c08b2. Rever alinhamento final na suite.
- XOS RC2 no Chrome • registo dia 11 atualiza, inserir depois dia 9 inclui indevidamente o dia 12. Aceita duas versões no dia 9. Não existe edição. A janela não conhece os vizinhos. Único consumidor direto é a tabela de impacto.
- Próximo • corrigir o fluxo de edição, janela e validação. Repetir com pnpm --dir web build e, em web, node scripts/check-owner-browser.mjs com XPENG_PLAYWRIGHT definido. Evidência em docs/audit/evidence.

## 3 · Isolamento e XOS
- P0 confirmado no Chrome. tmp/isolation.mjs e tmp/isolation.log. Produção grava 2 ZIP + 2 GPS, RC2 abre ambos, adiciona o dia 13, produção com estado antigo adiciona 14 e elimina 13. Outra porta sem base. Esquecer elimina também a cópia da produção. Sem tráfego externo.
- Commit 86affc45ef48990bf76512f394ab2e96f15c997c. XOS v8 sem migração. Testes test-xos-history e test-google-drive (99 pedidos, agora com conteúdo real sintético), reimportação, GPS, incremental e RAW passaram. check-owner-browser passou em Chrome, Edge e Firefox, com 12 métricas verificadas no regresso e nova sessão. WebKit Windows, Blob em IndexedDB falhou no contexto efémero e houve erro de integridade ao reabrir no persistente. Investigar controlo RC2.
- tmp/dashboard.mjs passou em Chrome com baseline 2.8, cache, regressões, ecrãs e edição. Adaptação temporária da asserção rc.1 para rc.2, sem comparação visual antiga. tmp/compat.mjs e browser-compat do arquivo sintético rc-compat passaram para v1–8. V6 continua derivada de v7.
- Próximo • ler tmp/perf.log, tmp/test.log, tmp/python.log, tmp/simple.log, validar rollback escrito, aritmética, Drive, falhas e WebKit. Consultar git log -3 e git status -sb antes de retomar. Build de produção apenas local.

## 4 · Verificações finais do código
- Python 4/4. pnpm --dir web test passou os 38 scripts, test:phase-a passou. pnpm audit sem avisos conhecidos. Bundle local com VITE_RELEASE_CHANNEL=production e cliente público do workflow, 61 ficheiros em web/dist. Manifesto docs/audit/evidence/build.sha256. Chrome repetiu as regressões das duas correções nesse canal.
- Ensaios tmp/storage.mjs • erro de quota, aborto e fecho em escrita preservam a gravação no Chrome. WebKit 26.5 para Windows falha a reabertura também na RC2. tmp/account.mjs • segundo utilizador simulado recebe ZIP e histórico só ao ligar após herdar preferências. tmp/maths.mjs com TZ Europe/Lisbon • 63 verificações coincidem, 3 divergem. tmp/edge-cases.mjs • 7 vs 4 km em Lisboa. Mistura G6/G9, duração, CRC e perda de campos no rollback confirmados.
- tmp/perf.log cobre 30 a 1095 dias com 1 Hz. tmp/navigate.log mede interações a 30 e 730 dias. tmp/route-proof.mjs verificou filtros, G6, G9, opção manual, níveis, 26 pedidos cartográficos por cenário, todos intercetados. Sem ligação real ao Drive.
- Próximo • redigir o parecer e gerar o HTML a partir do Markdown, verificar acessibilidade, links, manifesto e public-tree audit. Manter a versão RC2 nos metadados para não promover o candidato bloqueado.

## 5 · Retoma solicitada e controlo dos entregáveis
- Reconciliados os dois pedidos, os 58 identificadores, os dois commits, a RC2 limpa e o inventário de 17 imagens, dois ficheiros de prova e relatórios. Só docs/audit está por submeter. Nenhuma alteração pendente no código.
- Relatório navegável e Markdown prontos, com 3 P0, 7 P1, 3 P2 e 1 P3. A primeira versão embutia imagens, o que produziu um falso positivo no scanner de texto. A versão final usa os PNG relativos. Testes do relatório em 1440 e 360 px e verificação dos 61 hashes passaram. Public-tree passou com 313 ficheiros.
- WebKit sem retenção passou a reimportação isolada e as 12 métricas. A falha persistente foi reproduzida também na RC2. Pendente distinguir a reabertura de um separador do reinício do processo e validar a passagem pela fila de backup da interface com Drive simulado. Não repetir as suites gerais.

## 6 · Fecho da auditoria
- Reinício completo do Chrome com perfil descartável passou. O teste de integração reproduzível em docs/audit/evidence/check-xos-persistence.mjs confirmou a fila de sincronização da interface, os três uploads simulados após adicionar, editar e incrementar, uma transferência de restauro noutro perfil, zero reenvios e os 12 indicadores iguais nos dois acessos. As janelas de 7/14/30 dias, a exclusão de um dia com viagem e o cancelamento foram confirmados em pt-PT imperial escuro. Ver results.json, campos full-session, windows e contracts.
- Parecer entregue em INDEPENDENT_TECHNICAL_AUDIT_3.0.md e .html. Os testes de aceitação das correções têm prova funcional nos ambientes indicados. O limite WebKit Windows, a ausência de produtor autónomo v6, os cenários reais de Drive, Safari, equipamentos físicos, ampliação e leitores de ecrã ficam discriminados no relatório.
- Decisão NO-GO. A RC2 não foi alterada. O código auditado é 86affc45ef48990bf76512f394ab2e96f15c997c. O commit seguinte só contém documentação e provas. Sem RC3, lançamento ou alterações remotas.
- Próximo passo exato após autorização adicional • começar pelo isolamento do staging sem tocar nas chaves ou na origem da produção, depois revalidar o cenário P0-01 com duas abas e a conta de teste para P0-02. O plano de recuperação deve proteger as edições v8 novas antes de qualquer reversão. Não avançar para publicação a partir desta branch.
- Para retomar a partir da raiz XPENG, usar o bloco seguinte. Não é necessário repetir uma suite completa sem alterações que a justifiquem.

```powershell
Set-Location technical-audit
git status -sb
git log -3 --oneline
git diff --stat 86affc45ef48990bf76512f394ab2e96f15c997c HEAD
Get-Content docs/audit/INDEPENDENT_TECHNICAL_AUDIT_PROGRESS.md -Tail 31
Get-Content docs/audit/evidence/results.json -Raw | ConvertFrom-Json | Select-Object -ExpandProperty contracts
```

Os comandos de diagnóstico abaixo usam exclusivamente as builds locais já existentes e os dados sintéticos gerados pelos scripts. O diretório tmp é local e não faz parte do repositório. O Markdown é a fonte do HTML.

```powershell
$env:XPENG_PLAYWRIGHT = "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright"
$env:NODE_PATH = Split-Path -Parent $env:XPENG_PLAYWRIGHT
$env:XPENG_CHROME_PATH = "$env:ProgramFiles/Google/Chrome/Application/chrome.exe"
$env:PLAYWRIGHT_BROWSERS_PATH = "$HOME/AppData/Local/ms-playwright"
node web/scripts/test-routing-profile.mjs
node web/scripts/test-xos-history.mjs
node docs/audit/evidence/check-xos-persistence.mjs
node tmp/isolation.mjs
node tmp/account.mjs
$env:TZ = 'Europe/Lisbon'
node tmp/maths.mjs
node tmp/edge-cases.mjs
node tmp/report.cjs
node tmp/check-report.mjs
& "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe" scripts/audit_public_tree.py
```

Verificação final · 314 ficheiros no public-tree audit. HTML revisto a 360 e 1440 px, 13 secções, 14 problemas e 17 imagens descodificadas. As 61 entradas de build.sha256 coincidem. O hash do próprio manifesto é o dos bytes Git com finais de linha LF.
