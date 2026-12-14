# RC4 · Progresso

- Branch codex/drive-privacy-rc4 criada sobre 456953e. RC3 adbd70706fca644833fe97d5e08d433d27c70442 intacta. 7c9b93f guarda relatório, guias e prova da RC3. Git sem identidade predefinida, commits locais com identidade Codex por comando.
- Consultados os documentos da RC3, simulador de alteração de partilha e referência oficial de permissions.list, permissions, files e manage-sharing. Âmbito drive.file mantido.
- Próximo passo — centralizar validação de hierarquia, titular, permissões e transferências retomáveis. Testar com serviço em memória e perfis sintéticos.

- Implementados controlo central drive-privacy.js e mensagens PT/EN. Primeira matriz com os oito ficheiros sintéticos disponíveis — 22 condições negativas × três tipos sem pedidos de escrita. Após remover a partilha e autorizar novamente, 41 095 / 99 299 / 3 342 bytes aceites. Testados token, concorrência e retomas.
- Próximo passo — executar suites completas, dois builds isolados em tmp/rc4 e integração em Chrome e WebKit. Confirmar também manifesto, guia e configuração de lançamento.

- Suites verdes. A sandbox impediu a ligação simbólica do pnpm na primeira tentativa. Execução autorizada com as dependências locais passou os 43 testes JS do script test, test:phase-a e quatro testes Python. Produção e staging compilados fora de web/dist. CSP de staging aplicada.
- Chrome em perfis descartáveis passou aviso e revalidação, conta A/B, XOS, reinício e restauro, conflitos, abertura 2.8 e recuperação das duas cópias. WebKit Windows manteve 40 923 bytes em ambos os modos. Mesmo simulador com as três amostras e a partilha posterior ao consentimento — RC3 enviou 41 095 / 99 299 / 3 342 bytes, RC4 zero pedidos de escrita.
- Próximo passo — fechar notas, guias, teste PT e ambiente de validação, gerar ZIP e provas ligados à revisão exata. Sem OAuth real ou publicação.
