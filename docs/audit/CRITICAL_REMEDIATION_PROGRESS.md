# Correções críticas · RC3 local

Base 5fff878 (código 86affc4, RC2 5a17993 intacta). Branch codex/critical-remediation-rc3. Só dados sintéticos e builds locais. Para retomar, consultar git status -sb e git log -8 --oneline. Os identificadores curtos apontam para o código anterior à entrada que os regista.

## P0-01 · proteção local
- Ambiente em environment.js, workflow Pages, preferências, avisos, tutorial, App, persistência e Drive. Só a origem e o caminho públicos de produção ou a simulação em loopback com canal production conservam os nomes 2.8. Outros builds usam staging.* e Drive desativado. Nenhum SW, Cache Storage ou sessionStorage no produto. Sem migração inicial.
- Escrita e esquecimento com revisão dentro da transação. Perante conflito, exportar, recarregar e reconciliar. As versões antigas ainda abertas não têm esta proteção.
- Prova anterior em evidence/results.json, isolation. Ensaio de conta repetido com tmp/prod/web/dist, 65 374 + 19 799 bytes enviados ao simulador. Próximo passo • proteger sessões Drive e testar os dois builds em conjunto após corrigir os ZIP de teste.

## P0-02 · sessão e destino
- P0-01 em 313adce. Testes de onboarding, preferências, avisos e idiomas passaram. Drive e App usam o permissionId de about.get dentro de drive.file. Um token por tentativa, suspensão por separador e nenhum consentimento herdado. Cada envio de histórico cria um ficheiro separado, com custo de quota explícito. Reabertura e reconstrução passam por um Worker provisório.
- P2-03 é inseparável de P0-02. Uma revogação 401 tem de fechar a sessão para impedir a retoma da fila. Sem alteração dos outros adiados.
- test-google-drive e test-drive-sessions passaram. 81 pedidos simulados na primeira suite. Segunda suite com A/B, interrupções, acesso negado, quota, 401, concorrência e recuperação. check-rc3-drive aguarda build. Próximo • recuperação apenas de leitura e preservação de extensões do histórico. Drive real pendente.

## P0-03 · recuperação
- P0-02 em 3aecb8b. recovery.html independente com transação só de leitura, cópia anterior e atual na mesma transação local, exportação v8 com campos opacos e junção por identidade. Esquecer remove as duas cópias deste ambiente. Sem downgrade ou migração de esquema.
- test-forward-recovery com XPENG_28_ENGINE apontado para tmp/prod/web/src/engine/native-engine.js confirmou a perda em 2.8 e a conservação no caminho 3.0 com incremento e dois GPS. Repetir na interface após o ajuste WebKit. Próximo • veículo e integridade ZIP, depois calendário, energia, duração, tarifa e WebKit.

## P1-01 e P1-07 · admissão dos ZIP
- P0-03 em 4620d17. O motor valida CRC-32 por entrada lida, armazenada ou deflate, e o modelo em cada linha, família, incremento e reconstrução. Worker pede confirmação de veículo antes de juntar ZIP novo ao histórico. Sem VIN. Mesmo modelo depende da confirmação do utilizador. Os dados misturados no passado exigem reconstrução separada.
- test-archive-guards passou (G6/G9, recusa, aceitação, correção, corrupção sem mudança de tamanho e retenção). Fixtures geradas com CRC independente, GPX, CSV, motor, XOS e traduções passaram. Próximo • corrigir resumos temporais e energéticos em native-engine.js.

## P1-04 e P1-06 · meia-noite e WebKit
- P1-01/07 em 081fc85. Em WebKit Windows, a RC2 e a build auditada devolveram um Blob de 48 929 bytes após guardar 40 890. Mudou o hash total, manteve-se o de bytes 12–299. A nova gravação usa blocos ArrayBuffer em WebKit com leitura retrocompatível. O perfil persistente devolveu 40 890 bytes, com ambos os hashes iguais, e abriu a aplicação. Sem conclusão sobre Safari. Teste permanente check-rc3-webkit.
- ownership-metadata e test-ownership-metadata preservam 0 no início e no fim. Passaram custos e limites horários. A primeira build de produção e check-rc3-drive passaram com 12 métricas, três envios e uma transferência simulados. Próximo • reconciliação de meses e cobertura.

## P1-02, P1-03 e P1-05 · calendário, energia e tempo
- P1-04/06 em a69d3f6. Ambos os perfis WebKit Windows passaram com hashes completos e parciais. O motor preserva blocos físicos UTC, conclui o dia e sessões na janela lógica adjacente, recompõe dias com segundos e reavalia índices anteriores a partir do payload. Conserva referências a fragmentos anotados. Corrente incompleta dá indisponível e cobertura, zero real continua válido. Dashboard, grupos, meses e períodos atualizados.
- test-calendar-energy passou Lisboa, UTC, Catmandu e St. John's. Fronteiras, detalhe, carga, 60 viagens em 30 dias, tarifa e corrente. tmp/maths3.mjs 66/66, tmp/compat.mjs v3–v8 (v6 extraída de v7). Drive e sessões passaram, 83 chamadas na suite de cliente. A sobreposição de datas deixou de mover RAW distintos ao lixo para proteger os originais de outro histórico. Só há deduplicação por conteúdo e remoção explícita.
- Próximo • ensaio integrado na mesma origem incluindo 2.8, restauro e conflitos. Só então congelar a RC3.

## Integração · RC3
- Calendário, cobertura e retenção em ebb63e3. check-rc3-isolation em Chrome passou com 2.8, arranque vazio em staging, preferências, edição e leitura concorrentes, duas cópias recuperadas, arranque do processo, esquecimento e restauro. SHA-256 completo de produção e preferências intactos. tmp/legacy3.mjs v1/v2, ficheiros inválidos e incremento passaram.
- check-rc3-accounts reproduz opções antigas sem envio para B ao ligar ou cancelar. Uma confirmação manual envia só o histórico. test-drive-sessions cobre agora renovação atrasada, perda de rede, resposta parcial e download truncado. Sem estimativa ou persistência global de origem pedida pelo staging. Forçar canal staging por omissão na build e omitir o identificador OAuth.
- Próximo • gerar as builds definitivas, correr suites, verificar o candidato e atualizar o parecer. Validar o scanner sobre o índice Git completo.

## Congelamento
- Integração em 5959fb8. Versão 3.0.0-rc.3 em d7b3af7. Build dupla, 42 scripts de teste JS mais preparação, test:phase-a, 4 testes Python, v1–8, matemática e pnpm audit 98 dependências sem avisos. Repetidos isolamento, conta, Drive, WebKit Windows, Chrome e falhas locais de quota, aborto e fecho em gravação. Os processos Edge e Firefox falharam ao arrancar na sandbox, antes de abrir o produto. Repetir em perfis descartáveis com o acesso ao sistema necessário.
- Guias, política de privacidade, traduções e teste de divulgações alinhados com duas cópias locais e todas as versões Drive. Próximo • gerar ficheiros definitivos, revalidar textos e browsers, registar hashes e fechar relatório. Sem publicação.

## Fecho · 14 de dezembro de 2026

**CONDITIONAL GO para validação controlada.** Publicação suspensa. O commit do candidato é adbd70706fca644833fe97d5e08d433d27c70442, árvore web 962905eb85bf1559d7df8e08c752df9380aaa2f6. O commit de fecho só altera documentação. Consulte o [parecer](RC3_READINESS.md), a [versão HTML](RC3_READINESS.html), a [tabela e evidência dos 58 contratos](evidence/rc3-results.json), o [manifesto](evidence/rc3-builds.json) e o [aviso da 2.8](STABLE_2.8_RISK.md).

| Prioridade | Estado | Commits e dependências |
|---|---|---|
| P0-01 | Separação, revisão de escrita e eliminação verificadas | 313adce, 5959fb8. Origem independente pendente antes de staging público |
| P0-02 | Sessões e fila protegidas no simulador | 3aecb8b, ebb63e3, 5959fb8. Confirmar no Google real com contas de teste |
| P0-03 | Resgate sem downgrade verificado | 4620d17, a69d3f6. A 2.8 continua incompatível para regravar |
| P1-01, P1-07 | Modelo e CRC verificados | 081fc85. Confirmação de identidade física pelo utilizador |
| P1-02, P1-03, P1-05 | Fronteiras, energia e segundos verificados | ebb63e3. Confirmar anotações conflituosas nos casos antigos |
| P1-04, P1-06 | Meia-noite e WebKit Windows verificados | a69d3f6. Safari macOS e iOS pendentes |
| P2-03 | Fecho da sessão necessário a P0-02 | 3aecb8b. HTTP 401 testado |
| P2-01, P2-02, P3-01 | Backlog sem alterações opcionais | Ver riscos no parecer |

As repetições em perfis temporários de Edge e Firefox passaram. Chrome, Drive simulado, isolamento e WebKit Windows passaram. A página de resgate autónoma foi exercitada com notas, gráficos, grupo, XOS, tarifa, custo, configuração, GPS e RAW. O teste reabriu os bytes numa origem limpa. A validação HTML passou a 360 e 1440 px, 14 linhas e filtros. Public-tree passou com 334 ficheiros. Nenhuma publicação, autenticação pessoal, compra ou acesso a históricos reais.

Os ZIP locais ficam em tmp/rc3-adbd707, sem versionamento. O kit RC3-amostras-sinteticas.zip contém oito amostras e instruções. SHA-256 do kit 002522f963839fac643abd5d4f80e858e5698a105c0d1be2f4168f09e9c8612c. A pasta tmp é dispensável para o código. Os ensaios históricos requerem a distribuição 2.8 real compilada e o motor dessa revisão. Os caminhos seguintes referem-se à cópia de trabalho desta intervenção.

### Próximo passo exato

O proprietário decide a contenção da RC2 e o [hotfix 2.8.x](STABLE_2.8_RISK.md). Registar a [validação manual](RC3_MANUAL.md) usando exclusivamente perfis e contas de teste e avaliar a [revisão dos P0](RC3_P0_ULTRA.md). Não alterar main ou publicar sem nova autorização. Repetir apenas a regressão afetada se o código mudar.

```powershell
Set-Location C:/Users/seque/Documents/XPENG/technical-audit
git status -sb
git log -10 --oneline
git diff --exit-code adbd707 HEAD -- web src .github tests scripts
Get-Content docs/audit/RC3_READINESS.md
$env:XPENG_PLAYWRIGHT = "$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright"
$env:XPENG_CHROME_PATH = "$env:ProgramFiles/Google/Chrome/Application/chrome.exe"
$env:PLAYWRIGHT_BROWSERS_PATH = "$HOME/AppData/Local/ms-playwright"
$env:XPENG_28_ENGINE = "$PWD/tmp/prod/web/src/engine/native-engine.js"
$env:XPENG_STABLE_DIST = "$PWD/tmp/prod/web/dist"
$env:XPENG_STAGE_DIST = "$PWD/tmp/rc3-staging-final"
node web/scripts/check-rc3-isolation.mjs
node web/scripts/check-rc3-accounts.mjs
node web/scripts/check-rc3-drive.mjs
node web/scripts/check-rc3-webkit.mjs
node web/scripts/test-drive-sessions.mjs
node web/scripts/test-forward-recovery.mjs
node web/scripts/test-archive-guards.mjs
node web/scripts/test-calendar-energy.mjs
node web/scripts/test-routing-profile.mjs
node web/scripts/test-xos-history.mjs
```
