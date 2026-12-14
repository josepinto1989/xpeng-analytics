# RC3 · Progresso da revisão crítica final

14 de dezembro de 2026 · Apenas 3.0, sem publicação, alterações ao produto, contas reais ou históricos pessoais.

**Revisão concluída · NO-GO.** Para retomar, consultar o fecho no fim deste registo e o [parecer](RC3_FINAL_CRITICAL_REVIEW.md). As etapas intermédias estão registadas por ordem de execução.

- [x] Repositório técnico inicialmente limpo. Branch codex/critical-remediation-rc3, HEAD 456953e613583107efb09985585a74a889d5900f, apenas documentação e evidência após adbd70706fca644833fe97d5e08d433d27c70442. Árvore web comum 962905eb85bf1559d7df8e08c752df9380aaa2f6.
- [x] Localizados relatório, guias, provas, correções 313adce / 3aecb8b / 4620d17 e pacote sintético. Reutilizar os sete P1 onde não mudou a dependência.
- [x] P0-01 · confrontar nomes, transação de escrita e eliminação com dois separadores.
- [x] P0-02 · seguir sessão, consentimento e respostas tardias na interface e no cliente simulado.
- [x] P0-03 · validar cópias e leitura independente com alterações após atualização.

Passo seguinte à data — confirmar hashes dos pacotes e ler environment.js, persistent-history.js e recovery.js antes de reproduzir os cenários em perfis descartáveis.

## Verificação da base e ensaios principais

- [x] GitHub consultado em leitura. main de staging 5a179936450a207e51922650d7cdef11da64b552 e de produção c1a8d4e94630c985a7588d706d5a8552710da491. O origin do clone técnico aponta para o clone RC2 local. SHA-256 dos três pacotes, 131 entradas e kit de oito amostras + guia conferidos contra as pastas usadas.
- [x] P0-01 · check-rc3-isolation e test-persistent-history passaram. Abertura 2.8, conflito, reinício, preferências e eliminação só no staging. Não há barreira entre caminhos da mesma origem.
- [x] P0-02 · test-drive-sessions, test-google-drive, check-rc3-accounts e check-rc3-drive passaram em simulação. Zero envios ao ligar/cancelar. XOS, três envios e uma descarga sem reenvio. Falta validar o destino físico da pasta e o risco de permissões herdadas.
- [x] P0-03 · test-forward-recovery com motor 2.8 descartável, check-rc3-isolation e check-rc3-webkit passaram. Regravar em 2.8 perde XOS. WebKit Windows conservou 40 924 bytes em dois contextos.

Passo seguinte à data — simular em memória pasta privada e pasta partilhada com o mesmo titular. Verificar concorrência na criação e eliminação, bytes do resgate e alterações de manifesto com o kit sintético. Registos locais em tmp/final-review/.

## Retoma · verificações adicionais

- [x] Drive simulado, mesma conta A, autorizações separadas e ficheiros sintéticos. Com e sem partilha, os três pedidos de conteúdo avançaram. Nenhuma consulta de permissões. Evidência em tmp/final-review/drive.json. Risco crítico distinto da troca de token.
- [x] Resgate autónomo de três ficheiros passou, incluindo reabertura noutra origem. Reconstrução v7 para v8 conservou duas viagens e 6,5 km. Cada fonte em falta foi recusada pelo motor apesar da pré-seleção por data. Testes test-drive-history-refresh, test-xos-history e test-archive-guards passaram.
- [x] P2-02 · trocar um bit em Test-2 produziu Test-3 aceite. Um bit no bloco resultou em history_integrity. P2-01 permanece secundário segundo a prova anterior.
- [x] Ensaio extra de criação concorrente e resgate dos bytes parou no seletor do texto de perfil vazio. Ajustar idioma do teste e concluir apenas este ensaio. Faltam ambiente de validação, guia, evidência consolidada e parecer.

## Concorrência e interação concluídas

- [x] P0-01 · oito decisões de canal e origem confirmadas. Primeiras escritas em dois separadores deram um êxito e um conflito. Eliminação desatualizada recusada. Aborto da transação manteve as duas revisões.
- [x] P0-03 · perfil vazio sem criação persistente de base. 54 681 e 41 889 bytes descarregados idênticos às entradas. Preservados custos, perfil, configurações, diário, tarifa, XOS, gráfico, grupo, lembrete, GPS e registo RAW.
- [x] P0-02 · Chrome com dois separadores e serviço fictício. Libertar o resultado atrasado do Worker após ligar B provocou zero escritas. Substituir o histórico em B desligou o automático. O alerta global de conflito devolveu uma chave de tradução em ambos os idiomas. O aviso do painel está traduzido.
- [x] Provas válidas preservadas. O único ensaio interrompido por idioma foi concluído com idioma explícito. Recomendação provisória NO-GO devido a permissões herdadas no Drive.

Passo seguinte à data — preparar arranque local temporário com cliente OAuth de teste fornecido no arranque, separar staging e validação por porta e concluir relatório, guia e verificação dos entregáveis.

## Ambiente de validação preparado

- [x] tmp/rc3-validacao-local/Iniciar.cmd serve apenas a interface de loopback. Em Chrome descartável, portas 4176 e 4175 isoladas. Staging com 64 ficheiros e Drive desligado. Build de produção com 64 ficheiros e botão ativo usando ID fictício. Resgate de três ficheiros na mesma origem 4175. Cliente de produção recusado. Sem pedidos externos no ensaio, processos terminados.
- [ ] Consentimento OAuth real pendente de ID Web de um projeto de testes e duas contas sintéticas. Nenhum projeto externo criado. GitHub devolveu sucesso nos workflows Pages e Quality nos dois commits main. Não foi feita validação remota dos bytes servidos.

Passo seguinte à data — documentar estes limites, os resultados dos três P0 e as ações necessárias. Verificar a navegação do HTML e o diff final.

## Parecer e guia

- [x] Confirmada a alteração de permissões após ativar o automático em pasta privada. O transporte simulado recebeu o histórico, RAW e GPX com a pasta entretanto partilhada. NO-GO. Não há prova de incidente real.
- [x] Guia RC3_MANUAL.md, parecer Markdown e evidence/rc3-final-critical-results.json concluídos. Proposta de Pages noutra organização sem reutilizar a origem de produção. Nenhuma alteração definitiva ao produto.
- [x] Passo seguinte à data — gerar HTML local a partir dos dois documentos e verificar navegação, ligações, prova JSON e alterações finais.

## Fecho · estado atual e próximo passo exato

- [x] P0-01 e P0-03 validados com condições. P0-02 com novo problema crítico de destinatários. A fila não reutilizou as credenciais de B. A partilha herdada de pastas não foi verificada pelo cliente. Não há demonstração de incidente real.
- [x] Relatórios Markdown e HTML, guia e JSON concluídos. HTML com 12 ligações de navegação, 13 testes, dez ligações para ficheiros locais e três pareceres. Verificados controlos, âncoras e larguras de 360, 720 e 1440 px, sem pedidos externos nem deslocamento horizontal. Isto não substitui o ensaio da aplicação a 200%.
- [x] git diff --check sem erros. Sem diferenças de web, src, .github, tests e scripts entre a base e a cópia de trabalho. Sem commit ou publicação. Os ensaios auxiliares em tmp/final-review e o arranque em tmp/rc3-validacao-local são locais e não versionados.
- [ ] Próximo passo exato — o proprietário decide se autoriza uma correção limitada ao controlo da pasta Drive, incluindo mudança de permissões após consentimento. Usar a matriz D5 e a evidência adicional drive.shareAfterConsent como critério. Não retomar auditorias ou repetir a bateria geral.
- [ ] Depois de corrigir, confirmar novo commit, hashes e regressões afetadas. Faltam projeto OAuth de teste e validação real A/B, checklist em Windows, Android e Safari iOS/iPadOS, macOS se disponível, autorizações de contenção e de staging independente e aprovação específica para produção.
