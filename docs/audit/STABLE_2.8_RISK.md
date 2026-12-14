# Aviso ao proprietário · XPENG Analytics 2.8.0

**Prioridade crítica. Recomendo um hotfix 2.8.x independente da RC3.** Esta análise não comprova qualquer incidente numa conta real. O risco foi reproduzido apenas com ficheiros sintéticos e uma API simulada.

## O que está exposto

A ponta de [produção 2.8.0](https://github.com/josepinto1989/xpeng-analytics/commit/c1a8d4e94630c985a7588d706d5a8552710da491) continuava em c1a8d4e a 14 de dezembro de 2026. A [RC2 pública](https://github.com/josepinto1989/xpeng-analytics-staging/commit/5a179936450a207e51922650d7cdef11da64b552) continuava em 5a17993. A correção local não altera nenhum dos sites.

| Gravidade | Quem pode ser afetado | Evidência | Intervenção proposta |
|---|---|---|---|
| P0 · conta errada | Quem reabre com opções de sincronização e arquivo ativas e escolhe outra conta, incluindo num perfil partilhado | Build 2.8 local, credenciais simuladas, preferências de A e ficheiro antigo inexistente em B. Antes de ligar, zero pedidos. Só a ligação a B produziu dois uploads de 65 374 B de ZIP e 19 799 B de histórico. A opção GPS usa a mesma fila. Não houve ensaio GPS entre contas na 2.8. | Repor opções em cada sessão, verificar permissionId, invalidar filas e pedir confirmação por destino e tipo de dados. |
| P0 · substituição ou eliminação local | Quem abriu os dois sites no mesmo perfil, ou mantém separadores concorrentes | A RC2 abriu dois ZIP e dois percursos guardados pela 2.8. Uma gravação posterior da 2.8 perdeu o incremento do outro separador. Esquecer em staging apagou a entrada visível em produção. Ver [ensaio original](evidence/results.json), campo isolation. | Retirar a aplicação ativa da rota antiga de staging mediante autorização. Verificar a revisão em cada escrita e eliminação na estável. |
| P0 no regresso de versão | Quem abre e volta a guardar um v8 da 3.0 na 2.8 | Repetição com o motor 2.8 em test-forward-recovery. XOS, custos, configurações e variante removidos. Só abrir preservou os bytes. | Rejeitar escritas incompatíveis e preservar o original. Nunca recomendar a 2.8 para recuperar dados editados em 3.0. |
| Risco de recuperação | Utilizadores dependentes de uma única cópia Drive | Leitura do [cliente 2.8](https://github.com/josepinto1989/xpeng-analytics/blob/c1a8d4e94630c985a7588d706d5a8552710da491/web/src/google-drive.js#L518-L555). Limite zero, atualização do ficheiro atual e remoção das recuperações após sucesso. Não foi demonstrada perda no Drive real por falha de rede. | Guardar versões separadas, preservar os originais distintos e validar a quota antes de anunciar sucesso. |

## Medidas imediatas

1. Evitar novos acessos ao staging público no perfil habitual. Não usar Esquecer nem limpar os dados do site nessa origem.
2. Antes de mudar de conta, desligar o Drive com os envios automáticos desativados. Se houver alterações, exportar o histórico na versão que o criou. Conservar os originais e as cópias em separado.
3. Se já ocorreu uma troca de conta, verificar pessoalmente os ficheiros e as permissões das contas envolvidas, incluindo Raw Files e Original GPX files. Preservar cópias válidas antes de remover qualquer ficheiro indevido. A existência de um ZIP pode implicar dados mais sensíveis do que o histórico processado.
4. Priorizar a contenção da RC2 e um patch de segurança na linha estável, com duas contas de teste, validação de regressão e aprovação própria. O lançamento da 3.0 não é pré-requisito para o hotfix.

Não foi feita qualquer alteração, autenticação ou publicação na versão estável.
