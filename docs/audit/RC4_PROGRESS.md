# RC4 · Progresso

- Branch codex/drive-privacy-rc4 criada sobre 456953e. RC3 adbd70706fca644833fe97d5e08d433d27c70442 intacta. 7c9b93f guarda relatório, guias e prova da RC3. Git sem identidade predefinida, commits locais com identidade Codex por comando.
- Consultados os documentos da RC3, simulador de alteração de partilha e referência oficial de permissions.list, permissions, files e manage-sharing. Âmbito drive.file mantido.
- Próximo passo — centralizar validação de hierarquia, titular, permissões e transferências retomáveis. Testar com serviço em memória e perfis sintéticos.

- Implementados controlo central drive-privacy.js e mensagens PT/EN. Primeira matriz com os oito ficheiros sintéticos disponíveis — 22 condições negativas × três tipos sem pedidos de escrita. Após remover a partilha e autorizar novamente, 41 095 / 99 299 / 3 342 bytes aceites. Testados token, concorrência e retomas.
- Próximo passo — executar suites completas, dois builds isolados em tmp/rc4 e integração em Chrome e WebKit. Confirmar também manifesto, guia e configuração de lançamento.

- Suites verdes. A sandbox impediu a ligação simbólica do pnpm na primeira tentativa. Execução autorizada com as dependências locais passou os 43 testes JS do script test, test:phase-a e quatro testes Python. Produção e staging compilados fora de web/dist. CSP de staging aplicada.
- Chrome em perfis descartáveis passou aviso e revalidação, conta A/B, XOS, reinício e restauro, conflitos, abertura 2.8 e recuperação das duas cópias. WebKit Windows manteve 40 923 bytes em ambos os modos. Mesmo simulador com as três amostras e a partilha posterior ao consentimento — RC3 enviou 41 095 / 99 299 / 3 342 bytes, RC4 zero pedidos de escrita.
- Próximo passo — fechar notas, guias, teste PT e ambiente de validação, gerar ZIP e provas ligados à revisão exata. Sem OAuth real ou publicação.

## Fecho local

- Candidato 304065a61ebe2bfbdc78f527b8840fa8c96d5e18, árvore web ac4ee7958ee5a3dde597df2b9acdff0bdfa498ab. Guia, configuração de staging e recuperação preparados. Aviso PT a 390 px com teclado e EN confirmados. Resgate autónomo e resposta tardia entre dois separadores passaram.
- ZIP em tmp/rc4 verificados, 133 ficheiros. Auditoria da árvore pública passou com 348 ficheiros. Ligações locais e revisão do manifesto verificadas. Arranque em tmp/rc4-validacao-local com cliente fictício validado. Processos parados. Sem acesso real ao Drive, publicação, alterações à 2.8 ou custos.
- [Parecer](RC4_READINESS.md) CONDITIONAL GO só para validação. Provas em evidence/rc4-results.json e evidence/rc4-builds.json.
- Próximo passo exato — abrir a opção 1 do arranque num perfil de testes e executar W1. Preparar o cliente de testes indicado em RC4_MANUAL.md e executar D1–D6. A partilha real do D5, o equipamento físico e as autorizações de publicação continuam pendentes.

## 15/12/2026 · Staging publicado

- RC4 preservada. RC5 cd7c12b67b56c7358c03fd28fded7869ea938351 em codex/rc5-staging-alerts corrige alertas de modelo e conflito PT/EN. Teste de regressão em web/scripts/test-i18n.mjs.
- O alojamento externo foi eliminado. O aviso 61e9e08 foi substituído pelo staging público original no GitHub Pages. A aplicação usa o prefixo staging. no armazenamento, com Drive desligado. A origem do navegador é partilhada com produção. Ver [configuração atual](../STAGING.md).
- Testes sintéticos públicos em tmp/rc5. Chrome XOS, conflito, integridade e recusas. Edge e Firefox incremento, reinício e resgate 3/2 fontes. Firefox precisou de repetir a abertura do painel após reinício. WebKit tablet e Chrome móvel emulados com toque. Curva PT/EN, confiança por teste separado. 58 contratos documentados com evidência anterior. Sem reprodução da anomalia do gráfico. 66 bloqueios simulados sem escrita. Drive real, Safari físico e leitor de ecrã pendentes. Sem autorização de produção.

## 15/12/2026 · RC6 · Abertura, energia e Journeys

- A migração reutiliza os blocos verificados. O motor só evita reconstruir fronteiras mensais quando os dias locais e as sessões estão separados. Mantêm-se os hashes e os detalhes a pedido.
- Distância e energia usam os mesmos intervalos medidos. A corrente em falta mantém o valor desconhecido. Simple e Advanced partilham a escala temporal. Journeys usa os separadores acessíveis do sistema de design.
- Testes locais com dados sintéticos passaram para pausas, energia nula, zero e negativa, migração, leituras repetidas e amostragem. Suíte web, Python, build de staging e verificação da árvore pública concluídos.
- Destino aprovado em [GitHub Pages](../STAGING.md), com chaves de staging separadas e Drive desligado. RC5 preservada em 5deef62. Sem publicação em produção.
