# Correções críticas · RC3 local

Base 5fff878 (código 86affc4, RC2 5a17993 intacta). Branch codex/critical-remediation-rc3. Só dados sintéticos e builds locais. Para retomar, consultar git status -sb e git log -8 --oneline. Os identificadores curtos apontam para o código anterior à entrada que os regista.

## P0-01 · proteção local
- Ambiente em environment.js, workflow Pages, preferências, avisos, tutorial, App, persistência e Drive. Só a origem e o caminho públicos de produção ou a simulação em loopback com canal production conservam os nomes 2.8. Outros builds usam staging.* e Drive desativado. Nenhum SW, Cache Storage ou sessionStorage no produto. Sem migração inicial.
- Escrita e esquecimento com revisão dentro da transação. Perante conflito, exportar, recarregar e reconciliar. As versões antigas ainda abertas não têm esta proteção.
- Prova anterior em evidence/results.json, isolation. Ensaio de conta repetido com tmp/prod/web/dist, 65 374 + 19 799 bytes enviados ao simulador. Próximo passo • proteger sessões Drive e testar os dois builds em conjunto após corrigir os ZIP de teste.
