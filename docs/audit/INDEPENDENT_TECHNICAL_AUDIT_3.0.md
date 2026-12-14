# XPENG Analytics 3.0 · Auditoria técnica independente

> **Atualização RC3.** O parecer abaixo refere-se ao código auditado antes das correções. Consultar o [estado dos 14 problemas e condições atuais](RC3_READINESS.md) e o [aviso da 2.8](STABLE_2.8_RISK.md).

**NO-GO · 14 de dezembro de 2026**

**Não publicar.** O staging pode substituir o histórico da produção. Um utilizador que mude de conta Google pode enviar os dados para a conta errada ao ligar o Drive. Voltar à 2.8 e guardar de novo pode apagar alterações feitas na 3.0. Os três cenários foram reproduzidos localmente com dados sintéticos, o segundo com um serviço Google simulado.

## 01 · Decisão e próximos passos

**As duas alterações pedidas estão implementadas localmente.** O planeador mostra os valores válidos com a confiança disponível. A edição XOS recalcula a comparação com os limites das versões vizinhas. A exportação e a reabertura conservaram os 12 indicadores em Chrome, Edge e Firefox. A fiabilidade da comparação continua dependente da qualidade da telemetria, do agrupamento diário e da utilização de um histórico por veículo.

**Prioridade imediata.** Até haver isolamento, evitar abrir o staging no perfil do navegador usado em produção e evitar ligar nele a conta Drive de produção. Para testar, usar outro perfil, uma conta exclusivamente de testes e cópias sintéticas. Não apagar o armazenamento do staging no perfil habitual. A operação também pode apagar o histórico de produção.

| Ordem | Condição para GO | Prova a exigir |
|---|---|---|
| 1 | Proteger histórico, conta e recuperação | P0-01 a P0-03 fechados. Dois separadores, dois ambientes e duas contas sem escritas cruzadas. Reversão sem perda de edições. |
| 2 | Corrigir os resultados errados e as falhas de integridade | P1-01 a P1-07 resolvidos nos casos descritos abaixo. Para WebKit, esclarecer a falha com Safari real e garantir recuperação nas plataformas suportadas. |
| 3 | Congelar uma única versão | Identificar o novo commit e artefacto, repetir as regressões afetadas, concluir o ensaio Drive e a verificação de dispositivos críticos. Obter autorização separada para publicação. |

O desenho mantém a aprovação. Os P2 e P3 não condicionam o lançamento. Não foi preparada uma RC3, nem alterada a numeração. Não houve publicação, autenticação Google real, migração ou acesso a históricos do proprietário. O backlog de 3.1 continua reservado, incluindo Your Year in Motion, Story of the Day, stories mensais e anuais, fluxos energéticos, mobile e acessibilidade.

## 02 · Código e artefactos verificados

| Âmbito | Identificação | Verificação |
|---|---|---|
| [Produção](https://josepinto1989.github.io/xpeng-analytics/) · 2.8.0 | [c1a8d4e94630c985a7588d706d5a8552710da491](https://github.com/josepinto1989/xpeng-analytics/commit/c1a8d4e94630c985a7588d706d5a8552710da491) | main, [Quality](https://github.com/josepinto1989/xpeng-analytics/actions/runs/41820356211) e [Pages](https://github.com/josepinto1989/xpeng-analytics/actions/runs/41820356027) com sucesso. |
| [Staging](https://josepinto1989.github.io/xpeng-analytics-staging/) · 3.0.0-rc.2 | [5a179936450a207e51922650d7cdef11da64b552](https://github.com/josepinto1989/xpeng-analytics-staging/commit/5a179936450a207e51922650d7cdef11da64b552) | main, [Quality](https://github.com/josepinto1989/xpeng-analytics-staging/actions/runs/49284743826) e [Pages](https://github.com/josepinto1989/xpeng-analytics-staging/actions/runs/49284743585) com sucesso. Árvore RC2 original limpa. |
| Correção do planeador | `f9335efd299572b42c40acbce4377e65470c08b2` | Primeiro commit isolado com testes. |
| **Código final auditado** | `86affc45ef48990bf76512f394ab2e96f15c997c` | Segundo commit, XOS e regressões. Clone local `technical-audit`, branch `codex/independent-technical-audit-3`. Documentação posterior separada. |

Verifiquei a ponta de ambas as branches duas vezes. As páginas e os JavaScript principais responderam HTTP 200. Recompilei as duas árvores com os respetivos lockfiles, canal e configuração pública. Os ficheiros principais publicados coincidiram byte a byte com os locais por SHA-256. A versão da 2.8 é declarada em `version.js` e fica num módulo separado. A comparação de entrada e os registos de publicação não certificam individualmente todos os recursos remotos.

| Recurso | SHA-256 |
|---|---|
| Produção · `index-CJkFfrAx.js` | `73046382b75d3ce3a7c80f48fa05d88f96dd15142e422bbb1d2fb97d6092326b` |
| Staging · `index-DO1QU1_r.js` | `cb877cd18f5163bacad3ca73f18c6a0312cf2c765a50efe1e612a5fe333f9200` |
| Local, canal production · `index-DMlfX9Lh.js` | `41e722d776b92a04fbdf1d2a539ccc606f174d8299e0e41926bc65e6dee63623` |
| [Manifesto dos 61 ficheiros locais](evidence/build.sha256) | `ea03a849a3aa87a92db850a6dbbbdf9c695922fb27b0a9cd68e4527cd759ea79` |

Primeiro registei a leitura independente de App, worker, formatos, comunicações e curvas. Depois confrontei-a com AGENTS, README, roadmap, sistema de design, arquitetura de experiência, matriz, validação da candidata, notas de versão, privacidade e staging. Recuperei a auditoria final e o plano de promoção no worktree 3.0-product-design, os relatórios visuais e de progresso na raiz e os produtores antigos em rc-compat. Reutilizei o trabalho visual já aprovado. [Diário e retoma](INDEPENDENT_TECHNICAL_AUDIT_PROGRESS.md) · [Resultados locais selecionados](evidence/results.json).

## 03 · Route Planner

A RC2 descartava explicitamente a confiança baixa em `web/src/curve-export.js`. A alteração mantém a seleção por período, terreno plano e velocidade muito estável. O filtro exploratório do gráfico continua independente. A origem é telemetria com altitude GPS. ABRP é uma estimativa de referência a 105–115 km/h. HERE e TomTom são cálculos de consumo por faixa. Nenhum destes três campos é uma medição direta, um valor manual ou uma referência do fabricante.

- Critérios preservados em `consumption-curve.js`. Pelo menos 5 viagens e 20 km dão confiança elevada. Pelo menos 3 viagens e 5 km dão moderada. As outras amostras válidas têm confiança reduzida. Cinzento marca indisponibilidade, com motivo.
- Nas tabelas com várias faixas, a legenda identifica o nível mais baixo presente e mostra uma amostra desse nível. Esta escolha de apresentação evita atribuir uma confiança nova ao conjunto. Uma tabela TomTom que ficaria inválida com pontos adicionais mantém a seleção anterior válida. Sem dois pontos válidos não se inventa uma tabela.
- Verificação independente da referência com 0,9944 kWh em 5,4694 km. O quociente vezes 100 dá 18,1812 kWh/100 km, apresentado como 18,2 ou também 3,42 mi/kWh. Os campos para copiar mantêm as unidades exigidas pelo formato. A linha HERE usa kWh/km, TomTom usa kWh/100 km.
- Chrome validou faixas com 1, 3 e 7 viagens, 7 dias e tudo, mudança de declive no gráfico, G6, G9 e perfil personalizado. Teste de função até 200 viagens por faixa. Ausência de altitude nos históricos densos deixou os três valores vazios. Testei os formatos localmente sem pedidos às APIs dos planeadores.

![Antes · RC2 oculta três resultados válidos](evidence/route-before-pt-PT-1440.png)

![Depois · valores, unidades, amostra e confiança reduzida](evidence/route-after-pt-PT-1440.png)

[Moderada](evidence/route-medium.png) · [Elevada](evidence/route-high.png) · [360 px PT antes](evidence/route-before-pt-PT-360.png) · [360 px PT depois](evidence/route-after-pt-PT-360.png) · [360 px EN imperial antes](evidence/route-before-en-360.png) · [360 px EN imperial depois](evidence/route-after-en-360.png) · [EN escuro antes](evidence/route-before-en-1440.png) · [EN escuro depois](evidence/route-after-en-1440.png).

## 04 · XOS e persistência

**Diagnóstico.** Na RC2 uma primeira adição simples atualizou logo a tabela. Não reproduzi um atraso universal. O formulário só criava e removia entradas. Aceitava dois registos na mesma data. O cálculo recebia a data selecionada e uma janela fixa sem considerar outras instalações, pelo que a introdução retroativa de uma versão não corrigia as fronteiras das restantes. Não encontrei uma cache de XOS desatualizada nem gráficos independentes que consumam estes registos. Tendências abre a mesma tabela de impacto.

**Alteração.** `PersonalEvPanels.jsx` conserva o identificador ao editar, seleciona o registo guardado, impede a segunda submissão enquanto aguarda a resposta e acusa duplicados e o limite de 250 entradas. Os antigos duplicados continuam legíveis para correção. `personal-ev-analytics.js` delimita os dois períodos pelas versões adjacentes e exclui dias de instalação por falta de hora. Mantive 7, 14 ou 30 dias como máximos de cada lado. Duas instalações em dias consecutivos deixam um intervalo vazio, assinalado por um travessão.

| Operação no mesmo ecrã | Antes | Depois |
|---|---|---|
| Registo a 11 de dezembro de 2026 | 1 dia, 5,5 km, 18,2 kWh/100 km | 1 dia, 3,25 km, 14,8 kWh/100 km |
| Editar para dia 9 | 0 dias com atividade | 2 dias, 8,75 km e 16,9 kWh/100 km |
| Mudar só o nome da versão | Identificador conservado | Métricas iguais para a mesma data |
| Eliminar a única versão | Seleção removida | Tabela desaparece |
| Inserir dia 11 e depois dia 9, selecionar dia 9 | Sem atividade anterior | Apenas dia 10, com 5,5 km. A RC2 incluía também dia 12. |

[RC2](evidence/rc2-xos.png) · [Adicionar](evidence/xos-add.png) · [Editar a data](evidence/xos-edit.png) · [Duas versões fora de ordem](evidence/xos-neighbours.png) · [Reabrir a exportação](evidence/xos-restore.png).

O worker serializa mensagens. `set_ownership` substitui os metadados e o resumo associado, mantendo os blocos de telemetria. `ownership_updated` substitui a referência em App e o painel volta a calcular com os novos dados, data, janela e capacidade. A persistência ainda serializa o ficheiro completo. As alterações manuais permanecem em `ownership.softwareUpdates` do histórico v8. Os ZIP, os ficheiros antigos e as datas originais de telemetria ficam intactos.

**Prova de recuperação.** Os testes importaram um v8 sem XOS, editaram e apagaram entradas, exportaram pela interface, fecharam o separador, reabriram e importaram os bytes descarregados noutro contexto sem retenção. As duas versões e as 12 linhas coincidiram. No motor passaram também ZIP incremental e repetido, GPS, reconstrução com RAW e histórico anterior, datas inválidas, ano bissexto, limite superior e identificadores repetidos. O simulador Drive guardou os bytes enviados e devolveu-os a um cliente novo.

**Teste de ponta a ponta.** Num perfil temporário de Chrome, ativei a gravação local e a sincronização simulada. A adição, a edição de data e versão com o mesmo identificador e o ZIP incremental produziram três backups. A entrada por Tendências coincidiu com O meu XPENG. Fechei o processo do navegador, relancei-o com esse perfil e confirmei os 12 indicadores. Noutro perfil vazio, a opção de abrir do Drive recuperou o mesmo resultado com uma transferência e sem novo envio. [Teste reproduzível](evidence/check-xos-persistence.mjs). No tema escuro em português e milhas, verifiquei as janelas de 7, 14 e 30 dias, a exclusão de um dia com viagem, o bloqueio de data vazia e o cancelamento.

**Limites.** Os RAW sozinhos não contêm os metadados manuais. O modelo atual pressupõe um veículo por histórico. Ver P1-01 e P1-02 antes de confiar em agregados mistos ou de fronteira mensal.

## 05 · Isolamento entre staging e produção

Os dois caminhos no GitHub Pages usam HTTPS, o mesmo nome de servidor e a mesma porta. O caminho não separa o armazenamento do navegador, como explica a [política de mesma origem da MDN](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy).

| Recurso | Resultado | Consequência |
|---|---|---|
| IndexedDB | `xpeng-analytics-local`, versão 1, loja `history`, chave `active` | Um só ficheiro para ambos. Contém histórico, referências RAW, GPS, grupos, notas, gráficos e metadados. O restauro é automático se autorizado. |
| localStorage | `xpeng-analytics.remember-history`, lembrete, definição de tema, idioma, unidades, guia e preferências | O lembrete alterado no staging ficou imediatamente legível em produção. O estado React de um separador já aberto não acompanha automaticamente a gravação no outro. |
| sessionStorage, Cache Storage e service workers | Nenhum uso aplicacional identificado. No controlo de outra origem, zero entradas, caches ou registos. | A cache HTTP de recursos estáticos versionados é distinta do histórico persistente. |
| Autenticação | Token OAuth em memória por cliente. `xpeng-analytics.google-drive.v1` guarda opções e identificadores comuns. | Não observei cópia do token entre separadores. A preferência de enviar originais pode atravessar uma mudança de conta. |
| Drive, RAW e GPS | Mesmo cliente OAuth nos dois JavaScript publicados. Mesma pasta XPENG Analytics, ficheiro atual, marcadores de pesquisa, Raw Files e Original GPX files. | Com autorização para a mesma conta, os ambientes procuram os mesmos objetos. O risco remoto foi simulado. Não consultei backups reais. |

**Ensaio com dois separadores.** Usei cópias das builds locais em caminhos diferentes de uma mesma origem de teste. A 2.8 gravou dois ZIP e dois GPX. A RC2 abriu-os sem importação, acrescentou o dia 13 e gravou três fontes. A 2.8 ainda aberta acrescentou o dia 14 e gravou três em vez de quatro. A 3.0 voltou a abrir os dias iniciais e o dia 14, sem o 13. A ação de esquecer eliminou a entrada visível em produção. Outra porta começou sem base ou preferências. Durante a simulação só ocorreram pedidos locais.

**Solução de menor risco.** Manter o endereço, a base, as chaves e o acesso Drive existentes em produção para que a 3.0 reconheça a 2.8. Retirar a aplicação ativa do caminho antigo de staging após autorização e servir ali apenas um aviso estático que não leia nem apague dados. Instalar o staging numa origem independente, com sincronização desligada por defeito, projeto OAuth de testes separado, conta de teste e marcadores e pastas diferentes. Restringir as origens permitidas. Verificar no Google Cloud as configurações que não são observáveis no cliente. Um segundo cliente no mesmo projeto ou outra pasta por si só não provam isolamento. Usar nomes separados de base e chaves como defesa adicional. Nunca copiar ou limpar automaticamente o armazenamento da origem antiga. Mesmo com origens separadas, proteger gravações concorrentes dentro da produção.

## 06 · Problemas por gravidade

Os dois pedidos do proprietário estão nos capítulos 03 e 04. Os problemas seguintes permanecem abertos. As propostas não foram aplicadas. Os caminhos de código são relativos a `web/src`, salvo indicação. A complexidade estima o trabalho de resolução. O risco estima a possibilidade de regressão.

### P0-01 · Uma gravação pode eliminar o trabalho de outro separador

**Confirmado.** `persistent-history.js:1–55` e `App.jsx:287–325,485–522,922–942` usam a mesma chave e uma escrita sem verificar a revisão de origem. Repetir a sequência do capítulo 05. O dia 13 desapareceu e esquecer removeu o histórico partilhado. A transação individual é atómica, mas o último separador a guardar pode substituir uma versão mais recente. Evidência em `isolation`.

**Correção e aceitação.** Separar o staging e comparar a revisão esperada dentro da transação de escrita. Oferecer recuperação ou exportação ao detetar conflito. Validar que adicionar 13 e 14 conserva ambos ou interrompe a segunda gravação com aviso, e que esquecer no staging deixa o hash da produção intacto. Complexidade alta, risco alto.

### P0-02 · Mudança de conta pode enviar originais sem nova confirmação

**Confirmado em simulação.** `google-drive.js:76–109` e `App.jsx:175–189,720–771,1003–1038`. Reabrir com sincronização e arquivo de originais anteriormente ativos, importar um ZIP e escolher outra conta ao ligar. O substituto local da API recebeu o ZIP de 65 374 bytes e o histórico de 20 161 bytes logo após a ligação. Nenhum envio antes da ligação. O botão explícito de desligar repõe as opções, mas mudar de conta após reabrir não exige passar por ele. Risco de enviar dados privados a um destino diferente. O mesmo desenho inclui uma opção GPS, sem ensaio de transferência GPS entre contas. Evidência em `account` e `drive`.

**Correção e aceitação.** Associar preferências e identificadores ao destino confirmado e ao ambiente. Suspender a fila e pedir consentimento para cada tipo de envio se a conta mudar ou não puder ser comprovada. Testar duas contas fictícias e duas contas reais de teste. Antes da escolha explícita do destino deve haver zero operações de escrita. Complexidade média, risco alto.

### P0-03 · A 2.8 elimina metadados da 3.0 ao voltar a guardar

**Confirmado.** O validador `ownership-metadata.js` da 2.8 só devolve os campos antigos. Abrir em 2.8 um v8 novo com XOS, configuração, perfil, custos, tarifa e GPS, reexportar e abrir em 3.0. Restaram a tarifa e os dois percursos GPS. Perderam-se a versão XOS, a configuração, os custos e a variante. Abrir sem escrever preservou os bytes. Um backup posterior pode tornar a perda permanente. Evidência em `math` e `ui`.

**Correção e aceitação.** Preparar e testar um caminho de recuperação que retenha campos desconhecidos ou bloqueie escritas de uma versão antiga. Preservar cópias independentes antes e depois da atualização. Ensaiar guardar localmente e no simulador Drive em ambas as direções e comparar os metadados completos. Complexidade alta, risco alto.

### P1-01 · Mistura de veículos no histórico ativo

**Confirmado.** `engine/native-engine.js:1274–1312` junta fontes por tempo e conteúdo sem validar a identidade do veículo. Adicionar um ZIP identificado como G9 ao G6 com atualização XOS manual. O histórico continuou identificado como G6 e a comparação absorveu 35 km do G9. O registo continua no seu ficheiro, mas as métricas são de dois veículos. Evidência em `math`.

**Correção e aceitação.** Detetar incompatibilidades antes da união e oferecer um histórico separado. Se o modelo coincidir e não houver identificador inequívoco, deixar o proprietário confirmar o veículo sem recolher um novo identificador pessoal. Testar G6/G9, dois veículos iguais e uma correção do mesmo veículo. Nenhum quilómetro do segundo deve entrar no primeiro. Complexidade alta, risco alto.

### P1-02 · A passagem de mês pode omitir viagens dos totais

**Confirmado.** `engine/native-engine.js:473–480,969–1028,1071–1075,1094–1101`. O motor separa blocos por mês UTC, agrupa os dias no fuso local e conserva apenas a última linha por data. Em Lisboa, importar 3 km às 23h10 UTC de 30 de abril e 4 km às 10h UTC de 1 de maio de 2026. A lista soma 7 km, mas o dia 1 e o XOS somam 4. Em UTC o controlo soma 7. Uma viagem única de três minutos a atravessar a meia-noite UTC fragmentou-se em duas e somou 2,98 em vez de 3 km. Evidência em `calendar`.

**Correção e aceitação.** Reconciliar fronteiras temporais antes de construir os totais locais. Preservar continuidade da viagem, carga e identificação de registos, recalcular rácios com numeradores e denominadores válidos. Testar mês, ano, mudanças de hora e fusos fracionários. A lista, os resumos, o XOS e a exportação devem concordar. Complexidade alta, risco alto.

### P1-03 · Falta de corrente apresentada como energia zero

**Confirmado.** `engine/native-engine.js:645–675,715–725,817–821`. Remover a corrente mantendo velocidade, tensão e potência de carregamento. Os acumuladores começam em zero e não distinguem ausência de pares válidos. Duas viagens de 15 e 20 km indicaram 0 kWh e consumo zero. Duas sessões indicaram 0 kWh na bateria e eficiência de 0%. Contamina comparações e estimativas. Evidência em `math`.

**Correção e aceitação.** Registar cobertura e propagar indisponibilidade até às agregações. Exibir a energia da rede quando observada. Testar corrente ausente, parcial e zero efetivamente medido, sem confundir os três. Complexidade alta, risco alto.

### P1-04 · As tarifas não conservam a meia-noite

**Confirmado.** `ownership-metadata.js:51,91–102` aplica valores por defeito quando a hora numérica é zero. Guardar ponta das 00h às 06h a 0,30 €/kWh e vazio a 0,10 €. A ponta passa a começar às 17h. Uma sessão de 10 kWh às 20h custou 3 € em vez de 1 €. Também o fim às 00h pode passar às 22h. Evidência em `math`.

**Correção e aceitação.** Aplicar a predefinição apenas a horas ausentes ou inválidas. Validar 00–06, 18–00, fronteiras exatas, ciclo de exportação e custo de propriedade. Não alterar retroativamente tarifas ambíguas sem confirmação. Complexidade baixa, risco médio.

### P1-05 · A duração agregada acumula arredondamentos

**Confirmado.** `engine/native-engine.js:817–819` arredonda cada dia a décimas de hora, `period-comparison.js:44` soma os dias. Com 30 dias de duas viagens de 20 minutos, a soma das viagens é 20 horas e a comparação indica 21. Evidência em `calendar` e `perf`.

**Correção e aceitação.** Acumular segundos ou minutos antes de arredondar a apresentação. Verificar 20 horas no exemplo, períodos parciais e históricos anteriores com detalhe disponível. Complexidade média, risco médio.

### P1-06 · Restauro local falha em WebKit para Windows

**Falha confirmada no ambiente de teste. Causa por isolar.** `persistent-history.js` grava o Blob, `engine/native-engine.js:1436–1473` valida-o ao abrir. Com perfil efémero o motor recusou armazenar o Blob. Com perfil persistente temporário a gravação indicou 40 889 bytes. Depois de fechar o separador, a reabertura deu `history_integrity`, tanto na RC2 como no código local. A exportação manual aberta pelo motor Node passou. O mesmo fluxo de armazenamento passou nos outros três navegadores. Evidência em `storage`. Não há demonstração de corrupção em Safari.

**Correção e aceitação.** Distinguir falha da implementação Windows, do transporte de Blob e da leitura de segmentos, comparando hashes antes e após reabrir. Validar Safari macOS e iOS, com e sem retenção e uma cópia externa recuperável. Se for exclusivo do ambiente de ensaio, registar a prova e encerrar. Complexidade incerta, risco alto.

### P1-07 · ZIP corrompido pode ser aceite

**Confirmado.** `engine/native-engine.js:155–205` verifica estrutura e tamanho, sem verificar o CRC declarado. Num ZIP sintético sem compressão, alterar um byte da corrente sem mudar o tamanho. A verificação independente do ZIP detetou erro em `driving_power_energy.csv`. O motor importou-o e a energia mudou de 3,333 para 3,334 kWh. O SHA-256 do ficheiro recebido identifica a nova sequência, mas não deteta este dano anterior à receção. Evidência em `crc`.

**Correção e aceitação.** Validar CRC por entrada durante a leitura, antes de adotar o novo estado. Testar entradas armazenadas e comprimidas, ZIP íntegro e corrompido, mantendo a última cópia válida. As fixtures ZIP antigas do projeto têm CRC fictício e exigem atualização no mesmo trabalho. Complexidade média, risco médio.

### P2-01 · A mensagem secundária de ZIP é pouco legível

**Confirmado.** Com ZIP inválido no tema claro, `styles.css:76` dá 1,44 para 1 a 13 px. A mesma mensagem surge por cima com 13,50 para 1 e o seletor volta a funcionar. [Captura local](evidence/error-new.png) · [RC2](evidence/error-rc2.png) · [WCAG 2.2, contraste mínimo](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).

**Correção e aceitação.** Recomendo corrigir antes da publicação por ser uma instrução de recuperação, sem a tornar condição isolada de GO. Usar o token de erro adequado e verificar pelo menos 4,5 para 1 nos dois temas, com teclado e leitor de ecrã. Complexidade e risco baixos.

### P2-02 · Cobertura incompleta da integridade e dos limites de memória

**Parte confirmada, risco de exaustão não demonstrado.** Em `engine/native-engine.js:247–280,1429–1473`, mudar apenas o texto de uma versão no manifesto mantendo o comprimento foi aceite. As somas cobrem os blocos, não todo o manifesto. O limite de manifesto é 64 milhões de bytes. O modo móvel reduz o tamanho dos blocos de alocação, sem aplicar o orçamento global indicado ao motor. O teste com orçamento de um byte passar não prova limitação. Evidência em `math` e leitura do código.

**Correção e aceitação.** Avaliar integridade global compatível, limites de expansão e cancelamento com ficheiros sintéticos de tamanho controlado. Um checksum permite detetar dano acidental, sem autenticar o autor. Não alterar o formato neste trabalho. Complexidade média a alta, risco médio.

### P2-03 · Um token revogado continua a parecer válido ao cliente

**Confirmado no cliente simulado.** Em `google-drive.js:162–171,587–591`, devolver HTTP 401 durante a validade temporal. O pedido falha com erro de autorização, mas `isAuthorised()` ainda devolve verdadeiro. Alguns caminhos da interface desligam o estado visual. Pode haver novas tentativas com o mesmo token. Evidência em `drive`.

**Correção e aceitação.** Invalidar o token local após 401 e exigir nova autorização. Manter quota e limitação de pedidos como erros distintos. Ensaiar revogação durante upload e retoma. Complexidade baixa, risco médio.

### P3-01 · A validação automática de atualização ainda espera RC1

**Confirmado por inspeção.** Em `web/scripts/check-phase-a-browser.mjs:882`, ativar o percurso com `XPENG_STABLE_DIST` leva a uma asserção fixa da RC1. Usei uma cópia temporária com a versão correta. O teste de atualização passou com essa alteração. A rotina não faz parte de `pnpm test`.

**Correção e aceitação.** Ler a versão de uma referência imutável do ensaio e verificar os dois canais com o script original, incluindo alterações produzidas após o upgrade. Complexidade baixa, risco baixo.

## 07 · Auditoria matemática

Defini valores esperados fora das funções da aplicação e gerei ZIP com relógio, velocidade, tensão e corrente controlados. O ensaio independente `math` produziu **63 correspondências e 3 divergências**. As divergências foram a tarifa e duas leituras sem corrente. Os ensaios de calendário, mistura de veículos, integridade e reversão são adicionais. A primeira referência de teste do G6 confundia capacidade bruta com útil. Corrigi o valor esperado depois de verificar a ficha oficial e testei as duas grandezas separadamente.

| Grupo | Controlo e leitura |
|---|---|
| Distância, tempo, velocidade e energia | 20 minutos a 60 km/h dão 20 km. 400 V × 30 A dão 12 kW e 4 kWh, ou 20 kWh/100 km. Uma segunda viagem de 10 minutos a 90 km/h e −10 A recuperou 0,667 kWh. O caso de 20 minutos atravessou a mudança de março em Lisboa. |
| Carregamento | Meia hora AC a 11 kW deu 5,5 kWh de rede e 5 kWh na bateria. Meia hora DC a 100 kW deu 50 e 45 kWh, perdas de 5 kWh e eficiência de 90%. A etiqueta AC/DC é uma inferência pelo pico de 20 kW, não uma leitura do conector. |
| Agregação | 2 kWh/10 km e 9 kWh/90 km deram 11 kWh/100 km. Uma linha sem energia foi ignorada no teste de pares. Eficiência ponderada de 81%. Mediana de 5, 10, 20, 50 e um nulo igual a 15. Denominador zero sem resultado. Ver os casos em que o motor já entrega zero em vez de nulo. |
| Bateria e exposição | 45 kWh por 60 pontos de SOC estimam 75 kWh úteis. 50 kWh carregados equivalem a 2/3 de ciclo. Em 5 400 segundos válidos, 1 200 s a SOC ≤10% e temperatura ≤0 °C, 600 s a SOC ≥90% e temperatura ≥40 °C. Mede cobertura observada, não o tempo entre importações. |
| Curva pessoal de carga | Para potências 10, 20 e 30, média e mediana de 20 kW, P10 de 12, P90 de 28. O marcador de 30% é a regra de três sessões × 10 do motor, sem significado de intervalo estatístico. Uma faixa interior interpolou 25 kW. Nenhuma extrapolação na extremidade. |
| Calculadora e autonomia | 15 pontos de 80 kWh a 80% de eficiência dão 12 kWh úteis, 15 kWh de rede, 3 de perda, 3,75 € a 0,25 €/kWh e 37 minutos a 20, 25 e 30 kW por intervalos iguais de energia. Simulação de 90 a 15%, 80 kWh, 20 kWh/100 km e acréscimo de 20% deu 250 km. |
| Otimização, custos e perfis | Duas sessões de 45 kWh/30 min, consumo 15, dão 10 km por minuto e índice 100 face ao próprio grupo. Depreciação 30 € mais 3 € de energia em 100 km deu 0,33 €/km sem somar a compra. Categoria gratuita, valor manual e configuração temporal passaram. |
| Imperial e benchmarks | 100 km deram 62,1371 mi. Passar de 20 para 15 kWh/100 km representa +33,33% em mi/kWh. A razão é inversa. Testados zero, campos em falta, valor infinito no planeador, duplicados e ano bissexto. |

**Referências verificadas.** [G6 2024](https://s-cdn.xpeng.com/commoncms/prod/2025-05-21/206396d2a8934ed588fbd6218d333533.pdf#page=3) Long Range com 87,5 kWh úteis. [G6 2025](https://s-cdn.xpeng.com/commoncms/prod/2026-02-17/1e59f0f585b946bab92a490f63db1d8c.pdf#page=3) Long Range com 80 úteis e 80,8 brutos. [G9 2025](https://s-cdn.xpeng.com/commoncms/prod/2026-02-17/29c223a7813c40d5976fd1717282436a.pdf#page=3) Long Range com 92,2 úteis. O perfil personalizado de 78 kWh foi tratado como valor do proprietário. Não validei cada mercado e variante. O ensaio de precisão não certifica sensores, química ou degradação real.

## 08 · Integridade e compatibilidade

| Versões | Nível da prova | Resultado |
|---|---|---|
| v1 gzip e v2 | Amostras sintéticas legadas identificadas em rc-compat, reabertas em Chrome | Restauro e viagem visível. O processador antigo não suporta a edição XOS do motor nativo. Não demonstrei conversão integral destas versões com novos metadados. |
| v3, v4, v5 | Produção sintética repetida com os motores históricos arquivados | Abertura, séries de viagem e carga, exportação e reabertura com distância preservada. |
| v6 | Reconstruída a partir de um bloco mensal v6 produzido pelo escritor v7 | Versão reconhecida e uma viagem validada. Não localizei um produtor autónomo ou uma amostra sintética independente v6. |
| v7 e v8 | Produtores históricos e testes do motor em uso | Abertura, detalhe, ida e volta. A 2.8 e a 3.0 usam v8 com conjuntos diferentes de campos. |
| v9 e futuras | Sem escritor posterior identificado | O cabeçalho v9 sintético foi rejeitado conservando a sessão. Compatibilidade futura não comprovada. |

**Falhas e recuperação.** ZIP truncado, comprimento incorreto, histórico ilegível, v2 incompleto, versão desconhecida e alteração de um byte num bloco protegido deram erro. O ensaio Chrome manteve a viagem da sessão válida e aceitou o incremento seguinte. Injetei falha de quota ao guardar, abortei a transação e fechei o separador com uma escrita pendente. Em Chrome o hash da última cópia terminou igual nos três casos. Isto não garante a persistência de edições ainda por concluir nem cobre corte físico de energia, despejo por falta de espaço ou dois editores concorrentes.

Verifiquei deduplicação por conteúdo, GPX pendente e posterior associação, cortes de privacidade, recuperação com arquivos originais e reconstrução incompleta recusada. Os testes cobrem tarifas, classificações, notas, lembretes, grupos, gráficos e perfis em percursos específicos. Preferências do navegador e ficheiro portátil são armazenamentos distintos. Não se deve contar com a exportação para transferir sessão Google ou tema. Os formatos antigos não foram todos exercitados em todas as combinações.

## 09 · Google Drive, segurança e privacidade

- **Autorização.** O identificador público compilado é igual nos dois canais, com impressão SHA-256 `02aae617804f95a0d21a31b4ac978571afa33ff824f5f21430b7572286736052`. A aplicação pede [drive.file](https://developers.google.com/workspace/drive/api/guides/api-specific-auth), que restringe o acesso aos ficheiros criados ou autorizados para a aplicação. O identificador público não é uma credencial privada. O registo efetivo das origens, o consentimento apresentado pelo Google e as políticas do projeto exigem acesso administrativo fora desta auditoria.
- **99 pedidos simulados.** São operações HTTP internas ao teste, não 99 cenários. Cobrem descoberta, pasta, cópia atual, substituição, nova sessão, identificador obsoleto, novo dispositivo, duplicados por digest, RAW e GPX, transferência, eliminação e interrupção. O novo teste substitui o pequeno cabeçalho fictício por um v8 sintético e lê os bytes efetivamente recebidos pelo simulador.
- **Ensaios adicionais.** Token expirado exige reconexão, 403 de quota e 429 distinguem-se. Um 308 parcial retomou no byte 100. Falha de rede permanente interrompeu o envio. Dois clientes simulados chegaram ao mesmo ficheiro, sem prova de resolução de conflitos pelo servidor. A revogação real e as quotas Google não foram exercidas. P0-02 e P2-03 detalham os riscos.
- **Recuperação.** `RECOVERY_LIMIT = 0` em `google-drive.js:29–31,505–559`. A cópia atual é substituída e uma recuperação antiga de teste foi enviada para o lixo após sucesso, conforme `PRIVACY.md`. Uma asserção de zero recuperações pode passar sem haver qualquer cópia de segurança adicional. Conservar cópias independentes antes de testar ou reverter.
- **Rede.** Não encontrei backend de telemetria, tracking, upload obrigatório ou computação remota das análises. Fontes do sistema e recursos locais. Nas navegações densas sem mapas apareceram apenas GET locais. Abrir uma viagem com GPS gerou 26 tentativas de mosaicos OpenStreetMap em cada ensaio, bloqueadas no navegador de teste. Os índices dos mosaicos, o zoom e o endereço IP podem revelar a zona visualizada. Não observei envio do traçado GPX para o fornecedor. A página de privacidade descreve mapa e replay. Convém explicitar também o risco de origem partilhada e a reconfirmação da conta. O Drive autorizado pode enviar telemetria e originais automaticamente.
- **Entradas e saídas.** Revistos o escape de texto React, o XML dos SVG, CSV consolidado e de propriedade, JSON de benchmark e leitura GPX. Sem uso direto de `dangerouslySetInnerHTML`, `innerHTML` ou execução dinâmica encontrado nos percursos pesquisados. Células iniciadas pelos operadores usuais recebem proteção. O teste benigno de texto com sinal de igualdade e o escape de caracteres XML passaram. Não certifiquei todos os leitores de CSV, espaços de controlo, nem imunidade a XSS ou poluição de protótipos. GPX tem limites de 50 MiB e um milhão de pontos. Não executei cargas destrutivas ou testes ofensivos.
- **Dependências e publicação.** `pnpm audit` indicou zero avisos conhecidos na consulta, 98 dependências reportadas. Nenhum cabeçalho CSP nas duas páginas verificadas. Avaliar uma política compatível com workers, WebAssembly, GIS e mapas primeiro em ensaio. Workflows limitam a leitura do repositório, com escrita Pages e token de identidade no job de publicação. Actions usam etiquetas de versão mutáveis. Fixar por SHA é uma melhoria de manutenção.
- **Árvore pública.** O script `audit_public_tree.py` passou na árvore final. Examinei 1 165 objetos de texto e 71 imagens históricas alcançáveis pelos 126 commits até ao código auditado, procurei extensões de dados, padrões de segredo, identificadores e metadados fotográficos. Os alertas históricos encontrados eram termos de infraestrutura antiga e do próprio scanner. Revi em miniatura as 59 imagens versionadas e as 17 novas. A build local não contém históricos, GPX, CSV pessoais, chaves ou mapas de código. Não detetei telemetria pessoal nos materiais revistos. Há autoria pública declarada e metadados normais de Git. A triagem não permite prometer ausência absoluta de dados pessoais em todos os pixels, objetos antigos ou sistemas externos.

## 10 · Desempenho medido

Windows 10.0.26300, Intel Core i7-8565U, 8 processadores lógicos, 15,8 GiB de RAM. Node 24.22.3, pnpm 11.25.0, Chrome 159.0.8154.58. Uma passagem local, sem isolamento de carga do sistema. Dois percursos diários de 20 minutos e uma carga de 30 minutos por cada três dias, três famílias a 1 Hz durante a atividade. ZIP comprimidos por lotes de até 30 dias. Não há amostragem contínua em estacionamento nem GPS denso.

| Dias | Linhas | Viagens / cargas | ZIP acumulado | Abrir v8 | Exportar | v8 MiB | Pico RSS |
|---|---:|---:|---:|---:|---:|---:|---:|
| 30 | 270 210 | 60 / 10 | 2,03 s | 44 ms | 32 ms | 1,17 | 169 MiB |
| 182 | 1 635 672 | 364 / 60 | 15,95 s | 232 ms | 256 ms | 7,07 | 341 MiB |
| 365 | 3 283 953 | 730 / 121 | 32,54 s | 818 ms | 759 ms | 14,03 | 414 MiB |
| 730 | 6 573 309 | 1 460 / 243 | 68,17 s | 714 ms | 1 155 ms | 27,91 | 531 MiB |
| 1 095 | 9 862 665 | 2 190 / 365 | 100,51 s | 1 600 ms | 2 099 ms | 41,85 | 581 MiB |

A leitura ZIP exclui gerar os ficheiros. RSS é o máximo cumulativo do processo Node. O detalhe de uma viagem exigiu 0,73–2,53 s. A curva de consumo com duas faixas levou 2,6–33,6 ms, a de carga 0,4–1,3 ms. O recálculo XOS no motor ficou em 0,42–2,25 ms, média de 20 operações por tamanho, sem regravação. A exportação integral pode dominar o tempo de guardar. Os tempos não são limites garantidos.

| Interação no Chrome | 30 dias | 730 dias |
|---|---:|---:|
| Abrir ficheiro até painel | 903 ms | 1 682 ms |
| Filtrar 7 dias | 100 ms | 117 ms |
| Abrir Replay e chegar aos primeiros controlos | 492 ms | 483 ms |
| Entrar em My Charts | 126 ms | 135 ms |
| Abrir curva e parâmetros | 189 ms | 302 ms |
| Abrir simulador de autonomia | 84 ms | 117 ms |
| XOS até à tabela, sem retenção | 94 ms | 94 ms |
| Passar a Simples / voltar a Avançado | 400 / 66 ms | 400 / 83 ms |

Os tempos de interação incluem a automação e dois ciclos de desenho do navegador. A mudança para Avançado e a navegação não esperam pela conclusão de todo o processamento diferido. Os parâmetros de rota estavam indisponíveis nestes históricos sem GPS. No ensaio separado com GPS e dois trajetos, a abertura demorou 167 ms. Reutilizei o intervalo anterior de 199–200 ms para a primeira estimativa AC com oito ZIP e 50 ms para a edição manual, sem o extrapolar. Não medi memória total do navegador, fluidez prolongada de replay, reconstrução RAW densa ou dispositivos físicos.

## 11 · Cobertura funcional e suites

Revistos os **58 contratos** da [matriz existente](../design/FEATURE_PRESERVATION_MATRIX.md). A secção `contracts` dos [resultados](evidence/results.json) identifica a evidência utilizada para cada contrato, incluindo os percursos com cobertura anterior. A navegação e os testes não revelaram destinos removidos. Várias funcionalidades têm condições de fiabilidade por resolver. Não atribuo aprovação integral às 58.

| Contratos | Evidência combinada | Limite |
|---|---|---|
| NAV 01–05 e OVR 01–07 | Modos, pesquisa, preferências, estado, períodos, comparações, cartões e destaques | Agregações afetadas nas fronteiras e em campos incompletos |
| DRV 01–11 | Viagens, grupos, anotações, mapa, telemetria, CSV, condução, curva, comparação e replay | Mosaicos bloqueados de propósito. Sem ensaio prolongado. |
| CHG 01–10 | AC/DC, detalhe e filtros, custos, comparação, curvas pessoais, exportação, cálculo e estratégias | Tarifa à meia-noite, telemetria incompleta e APIs externas não validadas ao vivo |
| BAT 01–07 e OWN 01–06 | Capacidade, saúde, exposições, estacionamento, simulação, PDF, pneus, XOS, tarifas, lembretes, configurações e custos | Referências por amostragem. Mistura de modelos e rollback |
| ANA 01–02 e DAT 01–08 | Gráficos, relatório, importação, histórico, armazenamento, qualidade, exportação consolidada, RAW e Drive | Concorrência, integridade, WebKit e Drive real |
| SYS 01–02 | Entrada, erros, recuperação e pedidos externos | Contraste, consentimento e isolamento |

**Executado no código resultante.** Quatro testes Python, 38 scripts de `pnpm --dir web test` incluindo as novas regressões e o processador Pyodide, `test:phase-a`, compilações dos canais beta e production, auditorias de dependências e árvore pública. Verificação de diferenças Git sem erros. A repetição isolada da fase 18 passou. A fase 20 já integra o comando principal.

**Navegadores.** As duas correções passaram em Chrome 159.0.8154.58, Edge 159.0.4402.55 e Firefox Playwright 153.0. Português claro métrico e inglês escuro imperial, 360 e 1 440 px no planeador. Fluxo XOS em inglês nos três, também em português no Chrome. Chrome repetiu o fluxo no canal de produção. WebKit 26.5 para Windows apresentou parâmetros, edições e exportação, mas falhou na reabertura local. Sem retenção, um ensaio adicional em WebKit passou a reimportação isolada com os 12 indicadores iguais. A interceção de pedidos de teste foi adaptada para permitir leituras locais de Blob. O ensaio não equivale a Safari.

**Qualidade da suite.** A passagem do teste XOS anterior só exigia um cabeçalho. Agora verificam-se valores, limites e os resultados após o transporte. O simulador Drive usa os bytes enviados. O teste de persistência original concentra-se em lembretes e formatação. A simulação de falhas de IndexedDB complementou-o. Os testes do navegador permanecem fora do comando principal. O percurso Chrome adicional foi executado a partir de uma cópia temporária do script de interface, atualizando a versão esperada e omitindo a comparação de design antiga e a repetição visual de larguras. Passaram desktop e largura móvel, falhas do worker, carregamento, movimento reduzido, navegação avançada, edições e atualização com cache. Não executei o script original completo sem adaptações nem a paridade que exige um histórico externo.

## 12 · Publicação e reversão

### Promoção futura sujeita a autorização

1. Manter a produção em 2.8 e isolar o staging com autorização própria. O workflow atual publica automaticamente ao receber um push em main e também permite execução manual. Não fazer merge ou push enquanto houver bloqueios.
2. Corrigir apenas os problemas aprovados. Aplicar a numeração definitiva, changelog e notas antes da última validação. As notas atuais e a aplicação dizem RC2. Identificar os dois commits locais e todas as diferenças em relação à 2.8. Nenhum ficheiro das cópias com alterações pendentes entra automaticamente.
3. Proteger a branch e o ambiente Pages, restringir a origem e o SHA de execução, conservar o identificador da execução e o manifesto do artefacto aprovado. Se mudar o SHA, a configuração, o lockfile ou o conteúdo, interromper a promoção e rever o delta. A compilação local usou Node 24 e os workflows usam Node 22. Repetir no ambiente de entrega e aprovar os bytes efetivos.
4. Num ambiente isolado, restaurar a 2.8, criar alterações 3.0, exportar, recuperar e simular rollback. Exigir revisão da conta Drive, consentimentos, prova de retenção e checklist crítica. O material de design experimental fica exclusivamente no staging.
5. Só com autorização explícita promover o artefacto revisto. Verificar endereço, versão, recursos, ausência da faixa beta, configuração OAuth, importação sintética, persistência optativa e exportação. Parar perante discrepâncias. Nenhum destes passos de publicação foi executado.

### Recuperação sem destruir edições

1. Arquivar o artefacto 2.8 identificado acima e o futuro artefacto 3.0. Antes de qualquer atualização, conservar um ficheiro independente do estado anterior. Depois de haver edições 3.0, guardar separadamente o estado mais recente e confirmar o restauro numa origem isolada.
2. Perante risco de perda, suspender novas escritas e sincronização. Se não existir modo seguro para tal, preferir uma página temporária sem acesso ao histórico. Não apagar a base, não escolher «Esquecer», não regravar o único backup com a 2.8.
3. Repor o artefacto antigo apenas quando nenhuma gravação nova estiver em risco ou quando existir uma versão de recuperação testada que preserve os campos. Restaurar o serviço por artefacto imutável ou reversão revista, sem reescrever o histórico Git.
4. Comparar hashes dos originais e inventário semântico das cópias recuperadas, incluindo viagens, GPS, grupos, notas, tarifas, gráficos, perfil, configurações, custos e XOS. Manter ambos os ficheiros até confirmação. Se faltar algum campo, preservar a cópia 3.0 e recuperar numa versão compatível. Reativar sincronização só depois de confirmar a conta e a direção correta.

## 13 · Verificações manuais por concluir

Executar com dados sintéticos e contas exclusivamente de teste. Registar versão, dispositivo, resultado e captura de qualquer falha. Os controlos abaixo estão por concluir.

- [ ] **Drive real** · Conferir projeto, origens e consentimento para drive.file. Recusar, voltar a ligar, confirmar a conta, gravar e descarregar um v8 com XOS. Comparar bytes e indicadores.
- [ ] **Duas contas** · Ativar separadamente sincronização, RAW e GPS em A. Reabrir e ligar B. Confirmar que não há qualquer envio antes de nova autorização. Revogar e expirar a sessão. Testar falha de rede, quota e retoma com duas janelas.
- [ ] **Recuperação Drive** · Usar um destino descartável, verificar duplicação, ficheiro atual, conteúdo do lixo e política de retenção. Repor o histórico e reconstruir com e sem GPX, incluindo falha de cobertura RAW.
- [ ] **Safari macOS** · Comparar o hash guardado antes e depois do fecho completo. Importar v8, editar XOS, reabrir, exportar e repetir sem retenção. Cobrir navegação privada e armazenamento limitado.
- [ ] **iPhone e iPad** · Testar o seletor Ficheiros, rotação e ecrã dividido, edição de datas, teclado, curvas, suspensão, regresso, download e restauro. Confirmar que não há perda ao trocar de aplicação.
- [ ] **Android físico** · Abrir ZIP e v8 com memória limitada, alternar modos, usar o mapa com rede indisponível e recuperar após interrupção ou encerramento.
- [ ] **Leitores de ecrã** · NVDA, VoiceOver e TalkBack. Verificar navegação por títulos, foco, campos de unidade e confiança, motivo de indisponibilidade, datas repetidas, atualização da tabela e mensagem de erro de ZIP.
- [ ] **Ampliação real a 200%** · Confirmar foco visível, ausência de recortes, consulta e cópia dos parâmetros, controlos de edição e possibilidade de percorrer as tabelas em ambos os temas.

Uma revisão adicional com raciocínio Ultra só se justifica se a resolução das fronteiras mensais e a preservação dos identificadores de viagens exigirem uma nova estratégia de agregação. A dificuldade é reunir blocos sem duplicar amostras, invalidar notas ou quebrar o rollback. Não é condição autónoma de lançamento.
