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
