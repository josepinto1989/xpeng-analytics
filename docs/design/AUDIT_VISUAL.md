# Auditoria visual · XPENG Analytics 3.0

## Referência e método

A auditoria observa a aplicação renderizada na baseline **3.0.0-beta.19, commit 9c73eab**, com histórico sintético. As capturas mostram os estados dos ecrãs no momento da visita. A [auditoria técnica](AUDIT_TECHNICAL.md) documenta as fronteiras de código e os testes. O [inventário funcional](FUNCTIONAL_INVENTORY.md) inclui funções e condições que podem ficar abaixo da dobra ou exigir outra amostra.

## Percurso observado

| Passo | Superfície e estado | Avaliação | Observação e implicação |
|---|---|---|---|
| 1 | [Visão geral Simples](../../design-lab/evidence/baseline-01-simple.jpg) | Legível com hierarquia dispersa | Distância e energia têm leitura própria, mas os dois painéis grandes competem com o resultado principal. Dar precedência à conclusão do período e à tendência que a explica. |
| 2 | [Driver Cockpit Avançado](../../design-lab/evidence/baseline-02-advanced.jpg) | Funcional com contexto afastado | Indicadores, dupla escala do gráfico e pulso do veículo têm propósitos claros. A vista divide a atenção entre valores, gráfico e leituras numa coluna distante. Aproximar a unidade da série e transformar o pulso em acessos com estado explícito. |
| 3 | [Lista e detalhe de viagens](../../design-lab/evidence/baseline-03-journeys.jpg) | Completo e denso | A lista, pesquisa e separadores existem. Vários níveis de navegação e cabeçalhos competem antes da leitura da viagem selecionada. Identificar claramente o registo ativo e manter período, telemetria e acesso ao mapa na transição entre lista e detalhe. |
| 4 | [Carregamentos](../../design-lab/evidence/baseline-04-charging.jpg) | A tarefa principal demora a aparecer | Seis indicadores com peso semelhante e o painel de hábitos aparecem antes das sessões. O histórico e as ferramentas de análise necessitam de caminhos visíveis no primeiro ecrã. |
| 5 | [Bateria](../../design-lab/evidence/baseline-05-battery.jpg) | Estimativas precisam de contexto próximo | O formulário da versão precede os indicadores. O SOH relativo de 103,3% aparece na grelha e a explicação da estimativa está mais abaixo. Aproximar origem e confiança do valor. Conservar o estado indisponível onde a amostra não cobre estacionamento. |
| 6 | [Insights](../../design-lab/evidence/baseline-06-insights.jpg) | Boa entrada para análise, grelha irregular | O mês e as observações têm rótulos explícitos. No resumo, o custo isolado ocupa uma segunda linha e sobra um grande espaço entre a grelha e os gráficos. Organizar as métricas por significado e usar uma linha secundária para valores condicionais. |
| 7 | [Comparação de períodos](../../design-lab/evidence/baseline-compare.jpg) | Percurso identificável | Comparar tem um destino próprio e os dois períodos ficam próximos. Na migração, conservar os dois intervalos e dar a cada série e diferença uma identificação que sobreviva à mudança de escala ou de tema. |
| 8 | [Qualidade](../../design-lab/evidence/baseline-11-quality.jpg) | Estado compreensível, mensagens com igual relevo | O estado, o número de avisos e o calendário estão presentes. A cobertura, a ausência de avisos e os alertas recolhidos usam superfícies visualmente próximas. O estado atual deve ler-se antes da metodologia. |
| 9 | [Dados](../../design-lab/evidence/baseline-13-data.jpg) | Ações visíveis e histórico contido | O importador e a lista têm limites claros. A arquitetura proposta separa a pergunta sobre atualidade do histórico da ação de importar ou restaurar. Manter a lista delimitada. |
| 10 | [Definições em escuro](../../design-lab/evidence/baseline-14-data-theme.jpg) | Controlos visíveis na amostra | O painel abre por inteiro neste viewport e mantém as definições juntas. Validar foco ao abrir, fechar e regressar ao botão. Repetir com zoom e em ecrã baixo. |
| 11 | [Tablet](../../design-lab/evidence/baseline-16-tablet.jpg) | Leitura em coluna | A estrutura passa a empilhar áreas. Verificar quando lista e detalhe ainda cabem lado a lado e quando devem passar a vistas distintas. |
| 12 | [Telemóvel em escuro](../../design-lab/evidence/baseline-17-mobile.jpg) | A largura precisa de correção | A captura mostra uma barra horizontal e conteúdo que obriga a deslocação vertical antes do estado principal. O índice de destinos e os controlos precisam de se adaptar sem deslocação horizontal global. |
| 13 | [Telemóvel em paisagem](../../design-lab/evidence/baseline-18-landscape.jpg) | Altura disponível reduzida | O aviso beta ocupa uma parte relevante da área visível. Rever o custo vertical de aviso, cabeçalho, filtros e seletor de modo. |
| 14 | [Replay](../../design-lab/evidence/baseline-replay.jpg) | Seletor de data destacado | Três calendários ajudam a encontrar dias ativos, mas a vista inicial é dominada pela seleção. A entrada pode resumir a viagem escolhida antes de apresentar a análise completa. A captura confirma o seletor e o espaço de Replay. |
| 15 | [Os meus gráficos](../../design-lab/evidence/baseline-my-charts.jpg) | Ponto de entrada identificável | Há um destino para o estúdio e uma ação de criação. Reservar espaço para a pré-visualização e manter a configuração agrupada por objetivo. A captura mostra a entrada. |
| 16 | [Relatórios](../../design-lab/evidence/baseline-report.jpg) | Fluxo existente com muitos níveis | A página junta preparação, indicadores do período, resumo diário e detalhe de carga. Separar visualmente o que altera o documento da sua pré-visualização ajuda a perceber o efeito de cada opção. |
| 17 | [O meu XPENG](../../design-lab/evidence/baseline-ownership.jpg) | Tarefas de propriedade agrupadas | Tarifários, configurações e custos e lembretes partilham a página. Cada tarefa beneficia de um ponto de entrada e de confirmação próprios. A captura mostra a organização inicial. |
| 18 | [Charging Lab](../../design-lab/evidence/baseline-charging-lab.jpg) | Ferramenta identificada | A comparação entre sessões tem uma entrada própria dentro de Carregamentos. Manter o tipo e a seleção perto do resultado quando a ferramenta passar a um espaço Energia. |
| 19 | [Curva pessoal](../../design-lab/evidence/baseline-personal-curve.jpg) | Controles especializados visíveis | Filtros, curva e contexto pedem uma ordenação para quem chega pela primeira vez. Mostrar primeiro o resultado principal e oferecer o detalhe estatístico e as exportações no próprio espaço. |
| 20 | [Simulador de autonomia](../../design-lab/evidence/baseline-range-simulator.jpg) | Tarefa autónoma | O simulador tem um painel funcional dentro de Bateria. Manter visível a relação entre a mudança das entradas, o resultado e o suporte da estimativa. |
| 21 | [Tendências](../../design-lab/evidence/baseline-trends.jpg) | Visão longitudinal com várias séries | O histórico mensal e as ferramentas relacionadas competem pela primeira leitura. A arquitetura pode dar ao período e à métrica um contexto comum e encaminhar a comparação XOS para o espaço de propriedade. |

## Prioridades de design

1. **Hierarquia.** Abrir cada área com uma pergunta respondida e um ponto de entrada claro para a ação mais usada. Aproximar de cada métrica a unidade, fonte e confiança.
2. **Organização.** Aproximar lista, filtros e detalhe. Manter os painéis especializados acessíveis num espaço de trabalho com uma entrada própria. Variar a densidade entre Simples e Avançado.
3. **Legibilidade e estados.** Rever rótulos de eixos, valores, campos indisponíveis e posição dos avisos. Quando a informação depende da cor ou do hover, validar também a legenda, o toque e uma alternativa textual.
4. **Responsividade e teclado.** Verificar a largura do documento a 360/390/768/1024/1440/1920 px, a orientação horizontal e o documento com zoom. Testar foco visível, ordem de leitura, seleção e regresso entre lista, detalhe e definições.

## Limites da evidência

Os ficheiros ligados foram identificados pelo conteúdo visível. Capturas preliminares cujo nome sugeria um ecrã diferente foram excluídas desta lista. As capturas cobrem pontos de entrada, estados e exemplos responsivos. A amostra sintética utilizada em alguns passos não demonstra cada sinal, condição e percurso de erro. Sequências completas de playback, criação e exportação, manutenção, gravação de configuração e autenticação Drive real exigem validação funcional própria. Os temas, breakpoints e orientação têm observações de amostra, sem uma varredura de cada combinação em todos os módulos. As imagens não demonstram por si só conformidade WCAG, contraste medido, navegação completa por teclado, desempenho em dispositivo real ou preferência de utilizadores.

[Arquitetura proposta](INFORMATION_ARCHITECTURE.md) · [Matriz de preservação](FEATURE_PRESERVATION_MATRIX.md) · [Plano de implementação](IMPLEMENTATION_PLAN.md)
