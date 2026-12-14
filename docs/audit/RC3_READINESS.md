# XPENG Analytics 3.0.0-rc.3 · Parecer de lançamento

**CONDITIONAL GO · 14 de dezembro de 2026**

A RC3 está preparada localmente para validação controlada. **Manter a publicação suspensa.** Os dez defeitos P0/P1 têm correções e regressões locais aprovadas. A validação com contas Google de teste e em dispositivos reais continua necessária. A RC2 e a 2.8 públicas não receberam estas alterações.

**Ação prioritária.** Recomendo um [hotfix independente para a 2.8](STABLE_2.8_RISK.md). O ensaio com a aplicação estável e Drive simulado reproduziu o envio para uma segunda conta ao ligar. Evitar testar a RC2 no perfil habitual e não limpar os dados do site.

## 01 · Candidato local

| Referência | Valor |
|---|---|
| Branch | `codex/critical-remediation-rc3` |
| Commit exato do candidato | `adbd70706fca644833fe97d5e08d433d27c70442` |
| Árvore web | `962905eb85bf1559d7df8e08c752df9380aaa2f6` |
| Auditoria de partida | Código `86affc45ef48990bf76512f394ab2e96f15c997c` e documentação `5fff8788d7886d8b884ea48bdf00c6c852a966fb` |
| Baselines públicas | [RC2 5a17993](https://github.com/josepinto1989/xpeng-analytics-staging/commit/5a179936450a207e51922650d7cdef11da64b552) e [2.8.0 c1a8d4e](https://github.com/josepinto1989/xpeng-analytics/commit/c1a8d4e94630c985a7588d706d5a8552710da491) |
| Pacotes locais | [SHA-256 dos ZIP e dos 131 ficheiros](evidence/rc3-builds.json) · produção 64, staging 64 e resgate 3. Cada entrada extraída em memória foi comparada com a origem. |
| Limite funcional | [58 contratos preservados](../design/FEATURE_PRESERVATION_MATRIX.md). Drive bloqueado apenas no staging. Nenhuma funcionalidade analítica nova. |

## 02 · Estado dos 14 problemas

As prioridades são as da [auditoria independente](INDEPENDENT_TECHNICAL_AUDIT_3.0.md). «Corrigido» designa o resultado no código local e nos ensaios indicados. Os testes abreviados são ficheiros .mjs na pasta web/scripts.

| ID e prioridade | Problema | Estado | Correção | Evidência | Regressão | Risco residual |
|---|---|---|---|---|---|---|
| P0-01 | Staging e separadores sobrescrevem produção | Corrigido localmente | Nomes próprios, origem permitida, verificação de revisão e bloqueio Drive | Produção manteve SHA-256 e preferências após apagar e restaurar staging. Conflito exportável | check-rc3-isolation | Isolar a origem antes de staging público. RC2 antiga continua ativa |
| P0-02 | Histórico e originais enviados a outra conta | Corrigido em simulação | permissionId, sessão exclusiva, consentimentos independentes, novas versões, respostas tardias rejeitadas | Ligar B e cancelar produziram zero envios. Consentimento manual enviou apenas o histórico | test-drive-sessions, check-rc3-accounts, check-rc3-drive | Validar Google real. Pedido já entregue pode concluir em A. Versões ocupam quota |
| P0-03 | Regravar na 2.8 perde dados 3.0 | Recuperação alternativa validada | Cópias atual e anterior, manifesto com extensões, resgate só de leitura e correção em frente | Duas versões recuperadas com GPS e metadados. Cópia descartável regravada em 2.8 perdeu XOS | test-forward-recovery, check-rc3-isolation | Downgrade direto continua incompatível. Exportar antes e depois |
| P1-01 | Mistura de veículos | Corrigido | Comparar modelos por linha, família, incremento e reconstrução. Confirmar veículo físico na interface | G9 recusado sobre G6, recusa de segundo G6 e correção aceite | test-archive-guards | Mesmo modelo requer decisão humana. Misturas antigas não são separadas automaticamente |
| P1-02 | Perdas e fragmentação na passagem do mês | Corrigido | Blocos UTC preservados, janelas lógicas para eventos contíguos, dias recompostos | Lisboa 7 km nos três resultados. Uma viagem de 3 km em três minutos e carga contínua | test-calendar-energy | Rever originais em casos de duas anotações conflituosas nos fragmentos antigos |
| P1-03 | Corrente ausente produz zero | Corrigido | Cobertura por pares, indisponibilidade propagada a viagens, cargas e totais | Sem corrente ou cobertura parcial, valores dependentes ausentes. Zero medido mantido. Rede independente | test-calendar-energy | Dados incompletos reduzem as amostras válidas |
| P1-04 | Tarifa perde 00h | Corrigido | Predefinição só para horas inválidas ou ausentes | 00–06 e 18–00, transporte em v8. 10 kWh às 20h custam 1 EUR em 00–06 | test-ownership-metadata, test-calendar-energy | Não é possível inferir a intenção de horas antigas já alteradas |
| P1-05 | Soma de arredondamentos | Corrigido | Segundos dos instantes originais até ao fim da agregação | 60 viagens de 20 minutos em 30 dias dão 20 h. Três dias dão 2 h | test-calendar-energy | Um resumo sem detalhe original não permite reconstruir segundos |
| P1-06 | Restauro WebKit Windows | Corrigido em Windows | Partes binárias na escrita WebKit, aceitação do Blob antigo e controlo de tamanho | 40 922 B iguais antes e depois, hash integral e de segmento, perfis persistente e temporário | check-rc3-webkit | Safari e iOS por validar. A gravação binária pode exigir mais memória |
| P1-07 | ZIP corrompido aceite | Corrigido | CRC-32 e tamanho durante leitura por entrada, antes da adoção | ZIP armazenado e deflate íntegros aceites, danos recusados, histórico válido mantido | test-archive-guards | CRC deteta dano acidental e não autentica a fonte |
| P2-01 | Contraste secundário no erro ZIP | Backlog | Sem alteração visual | Auditoria 1,44 para 1, mensagem principal 13,50 para 1 | Revalidar contraste ao corrigir | Mensagem secundária pouco legível |
| P2-02 | Integridade do manifesto e limites globais | Backlog | Formato preservado | Ensaio voltou a aceitar alteração textual do manifesto. Blocos danificados recusados | test-native-engine e controlo matemático | CRC do ZIP não protege o manifesto .xpeng. Conferir hashes externos |
| P2-03 | Cliente mantém autorização após 401 | Corrigido com P0-02 | Revogar sessão local impede retoma da fila. Dependência indispensável | 401 invalida a sessão, quota e limitação mantêm diagnósticos próprios | test-drive-sessions | Revogação real por testar |
| P3-01 | Script de atualização espera RC1 | Backlog | Asserção histórica intacta | Ensaio autónomo com 2.8 e RC3 passou | check-rc3-isolation | O percurso antigo de check-phase-a-browser continua desatualizado |

## 03 · Resultados e limites

- **Testes automáticos aprovados.** pnpm test executou 42 scripts de teste e a preparação do processador. test:phase-a e quatro testes Python passaram. O teste de privacidade e a paridade das 1 802 traduções voltaram a passar após a última revisão de texto. As duas builds definitivas passaram. pnpm audit devolveu zero avisos em 98 dependências. [Evidência resumida](evidence/rc3-results.json).
- **Isolamento.** Dois canais na mesma origem local e um terceiro separador desatualizado. Preferências, abertura simultânea, incrementos, exportações, encerramento completo, cópia anterior e atual, eliminação de staging e recuperação. Nenhuma alteração detetada no histórico nem nas preferências de produção durante as operações de staging. Nenhum Service Worker, entrada de Cache Storage ou sessionStorage no ensaio. A eliminação global da origem nas definições do browser afeta os dois ambientes.
- **Drive.** 83 pedidos no teste do cliente, mais cenários separados com A e B. Pesquisa, token tardio, outro separador, upload inicial e em curso, download, RAW, GPS, restauro interrompido, 401, 403 de quota, 429, perda de rede, resposta parcial, expiração e recusa de identidade ausente. As versões anteriores permaneceram acessíveis no simulador. O cliente OAuth da build de produção mantém a impressão da 2.8. Na build de staging e no resgate a procura por identificadores OAuth compilados devolveu zero.
- **Atualização e recuperação.** A base da 2.8 abriu sem reimportação. Chrome conservou a última gravação em falta de quota, transação abortada e fecho durante uma escrita. O pacote de recuperação autónomo permitiu reexportar os dados numa origem de teste limpa. A 2.8 falhou o ensaio negativo de regravação, como esperado. [Procedimentos seguros e incompatibilidades](RC3_RELEASE_PLAN.md).
- **Compatibilidade.** v1 e v2 autênticos sintéticos abertos em Chromium. v3, v4, v5, v7 e v8 de produtores históricos passaram por detalhe e reexportação. v6 foi lida a partir do bloco de um produtor v7. Não havia produtor autónomo v6. O ciclo completo de edição continua a usar o formato nativo suportado.
- **Cálculos.** 66 controlos coincidiram. Testes adicionais em Lisboa, UTC, Catmandu e St. John's. O primeiro carregamento de índices antigos pode demorar mais por recalcular os resumos com os blocos verificados. Não se repetiu o ensaio de carga de três anos. Os números de desempenho da RC2 não certificam a RC3.
- **Route Planner.** Chrome, Edge e Firefox apresentaram ABRP 18,2, dois pares HERE e TomTom com confiança baixa, texto e legenda. Testes de dados insuficientes e regressão a 360 e 1 440 px em português e inglês, com ambos os temas e sistemas de unidades.
- **XOS.** Adição, edição retroativa, intervalos vizinhos, eliminação, persistência, ficheiro v8 isolado e 12 indicadores passaram nos três browsers. Chrome reiniciado e perfil novo no simulador Drive coincidiram. Três backups, uma transferência e zero reenvios após restauro.
- **Falhas de execução recuperadas.** A sandbox impediu inicialmente o registo de pnpm, a auditoria de rede e o arranque de Edge e Firefox. Foram repetidos com o acesso necessário. O WebKit Windows falhava com Blob composto na RC2 e passou com a nova persistência. Nenhum teste autorizado usa dados pessoais.
- **Ainda por executar.** Drive e consentimento reais, Safari macOS e iOS, Android físico, ampliação real a 200%, leitor de ecrã e percurso completo por teclado. Não foram efetuados testes de produção com autenticação, publicação, perda física de energia ou exaustão real de quota. Não há demonstração de incidente real na versão estável.

## 04 · Condições de lançamento

1. Rever a [exposição da 2.8](STABLE_2.8_RISK.md) e decidir a contenção da RC2 e o hotfix independente.
2. Rever os [três P0 com Ultra](RC3_P0_ULTRA.md), sobretudo as filas, os separadores antigos e os limites das cópias. A revisão está preparada e não foi executada por outro agente.
3. Completar a [checklist manual](RC3_MANUAL.md) com duas contas e equipamentos de teste. Qualquer falha de privacidade, integridade ou persistência reabre o bloqueio.
4. Seguir o [plano de publicação e recuperação](RC3_RELEASE_PLAN.md). Exigir isolamento de origem para staging público e aprovação expressa distinta por ambiente. A existência dos ficheiros locais não autoriza publicar.

O âmbito da 3.1 continua reservado. Os P2-01, P2-02 e P3-01 permanecem documentados sem intervenções opcionais.
