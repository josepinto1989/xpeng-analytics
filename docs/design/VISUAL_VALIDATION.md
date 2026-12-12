# Validação visual · XPENG Analytics 3.0

## Refinamento da beta.23

- [Visão geral com período completo](candidate/beta23-overview-full-period.png). O intervalo e a contagem de observações ficam junto ao gráfico, mantendo os indicadores do período acima.
- [Capacidade útil da bateria](candidate/beta23-battery-reference.png). As barras usam a mesma escala. O desvio é acompanhado por rácio, confiança, número de cargas e fonte.
- [Destaques sobre a página anterior](candidate/beta23-highlights-dialog.png). O fundo mantém o contexto. Os controlos de exportação e fecho ficam no cabeçalho do diálogo.
- [Fluxo de energia e história do mês](https://josepinto1989.github.io/xpeng-analytics-staging/design-lab/owner-experiments.html). Experiências independentes com dados sintéticos e sem dependências de rede.

## Redesign de referência

A comparação usa entradas sintéticas nas duas versões do dashboard. As propostas continuam disponíveis no [estudo original](README.md). O sistema comum usa a estrutura do conceito B no resumo Simples, o espaço de trabalho do conceito C no Avançado e as leituras do veículo do conceito A nos dois.

| Percurso | O que se observou e refinou | Evidência |
|---|---|---|
| Visão geral Simples | O destaque explica o período, seguido dos indicadores essenciais e do gráfico combinado. Num histórico curto, a indisponibilidade da comparação fica abaixo de um título compacto. A referência temporal fica ao lado de cada leitura do veículo. | [Antes](../../design-lab/evidence/baseline-01-simple.jpg) · [Depois](candidate/simple-overview-desktop.png) · [Mobile](candidate/simple-overview-mobile.png) |
| Visão geral Avançado | Os indicadores e a série mantêm escala de leitura prioritária. O veículo e as leituras de contexto ficam contíguos. As duas séries têm cores e traços distinguíveis. | [Antes](../../design-lab/evidence/baseline-02-advanced.jpg) · [Depois](candidate/advanced-candidate-overview.png) |
| Viagens | O resumo Simples tem estado de carga inicial e final quando observado. No Avançado, a hora e a data identificam a seleção, junto ao histórico. Os gráficos mantêm o cursor temporal e os mapas continuam associados às viagens com GPS. | [Antes](../../design-lab/evidence/baseline-03-journeys.jpg) · [Depois](candidate/advanced-candidate-journeys.png) |
| Carregamentos | O histórico, o custo da sessão e o laboratório têm acessos próprios. A informação técnica fica abaixo dos dados principais do registo. O gráfico de SOC e potência continua acessível ao abrir o histórico. | [Antes](../../design-lab/evidence/baseline-04-charging.jpg) · [Depois](candidate/advanced-candidate-charging.png) |
| Bateria | Capacidade, autonomia e confiança partilham a vista inicial. Utilização, simulador, medições e estacionamento têm separadores. | [Antes](../../design-lab/evidence/baseline-05-battery.jpg) · [Depois](candidate/advanced-candidate-battery.png) |
| O meu carro e definições | O painel de preferências usa um diálogo nativo. A configuração, histórico, dados e backups continuam disponíveis. O tema escuro, o idioma português e as unidades imperiais foram testados em largura móvel. | [Antes](../../design-lab/evidence/baseline-17-mobile.jpg) · [Depois](candidate/simple-my-car-dark-mobile.png) |

As dimensões são emuladas. Chrome, Edge e Firefox executaram os ensaios de desktop e largura móvel com dados sintéticos. O Chrome cobriu ainda 80 combinações, entre 320 e 1920 px, incluindo 844 × 390. Os testes de teclado cobriram a pesquisa, o atalho visível para conteúdo, o retorno de foco em Definições e os separadores de carregamento. O movimento do marcador GPS e a respetiva posição na elevação foram observados com dois pontos diferentes no gráfico da viagem. A galeria passou 14 combinações de tema e largura, incluindo os estados de erro e progresso. [Cobertura restante por funcionalidade](FEATURE_PRESERVATION_MATRIX.md).
