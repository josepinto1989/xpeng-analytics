# XPENG Analytics 3.1 · Backlog da auditoria visual

**11 melhorias P2 e 1 preferência P3.** Os identificadores 05–16 seguem a secção 7 da auditoria visual independente de 13–14 de dezembro de 2026. A intervenção na RC2 limita-se às quatro correções P1. Os exemplos abaixo documentam a RC1 (`fd1b762`) com dados sintéticos. Antes de planear uma alteração, confirmar o que se mantém na versão então em uso.

As referências de prova identificam as capturas originais do dossier local da auditoria. Para as consultar, procurar o identificador ou o nome do ficheiro em «Todas as capturas» na galeria local. As imagens e maquetes permanecem no dossier. [Roadmap](../ROADMAP_3.0.md).

A estimativa de complexidade inclui a verificação visual local. **B** corresponde a algumas horas até meio dia, **M** a meio dia até dois dias e **B–M** à transição entre as duas estimativas. O risco é o de uma regressão ao implementar a proposta.

## P2 · Acabamento com impacto na utilização

### 05 · P2 · Primeira vista no telemóvel

**Simples · Visão geral**

Na primeira vista a 360 px em PT, «Personalizado» ocupa uma linha e os primeiros números ficam no limite inferior. Na RC1, 2,8% e 3% expressavam a mesma mudança com precisões diferentes.

- **Proposta** · Aproximar o título e o seletor de modo, encurtar o rótulo de datas e usar a média anterior como apoio. Manter a correção de unidade e sentido da RC2.
- **Benefício** · Ver os quatro primeiros valores sem deslizar na dimensão ensaiada.
- **Complexidade** · M. **Risco de regressão** · médio. Validar nomes longos, ampliação e alvos de toque.
- **Evidência RC1** · `S360.png` · Maquete `#mobile`

### 06 · P2 · Custo sem preço conhecido

**Ambos · Visão geral, Início e Carregamentos**

Um traço aparece quando há cargas sem tarifa. A nota sobre o período no cockpit não explica por que falta o custo.

- **Proposta** · Indicar a cobertura de preços e o caminho para configurar tarifas. Mostrar zero só quando conhecido.
- **Benefício** · Distinguir um preço desconhecido de um carregamento gratuito.
- **Complexidade** · B. **Risco de regressão** · médio. Verificar preços parciais, moedas e isenções.
- **Evidência RC1** · `06-overview.png` · `97-recuperar.png` · Maquete `#custo`

### 07 · P2 · Texto de apoio e ressalva de saúde da bateria

**Ambos · Datas na barra lateral, pesquisa, navegação móvel e Bateria**

Alguns rótulos medem 7–9 px. A ressalva do índice relativo de saúde da bateria (SOH) fica truncada junto ao valor. A explicação completa só aparece mais abaixo.

- **Proposta** · Ensaiar texto de apoio de 12–13 px e rótulos compactos de 11 px. Reservar duas linhas para a ressalva do SOH.
- **Benefício** · Ler o valor e a ressalva em conjunto, com menos releitura.
- **Complexidade** · M. **Risco de regressão** · médio. Verificar o crescimento dos cartões a 360 px em PT e EN.
- **Evidência RC1** · `AX02-return.png` · `AX03-search.png` · `AX05-mobile.png` · `92-soh.png` · Maquete `#soh`

### 08 · P2 · Manter o nome do indicador na comparação A/B

**Avançado · Comparar em ecrã estreito**

A grelha de 620 px num espaço útil de 315 px exige 305 px de deslocação. No fim perdem-se o nome e A. A estrutura em divisões não expressa a relação nativa entre cabeçalhos e células. As provas mostram ensaios distintos em PT e EN.

- **Proposta** · Colocar o nome acima de A, B e variação em largura estreita. Garantir cabeçalhos semânticos, relações e acesso por teclado.
- **Benefício** · Associar cada diferença ao seu indicador numa única leitura.
- **Complexidade** · M. **Risco de regressão** · médio. Ensaiar unidades compridas, teclado e leitor de ecrã.
- **Evidência RC1** · `93-tabela.png` · `110-comparar-fim.png` · Maquete `#tabela`

### 09 · P2 · Encontrar o detalhe após escolher um registo

**Simples · Viagens e Carregamentos no telemóvel**

Selecionar a viagem de 200,8 km mudou a linha e parte do gráfico, mas o resumo atualizado ficou acima da vista. Carregamentos tem disposição semelhante. A dificuldade só foi reproduzida em Viagens.

- **Proposta** · Ensaiar primeiro em Viagens. Orientar a seleção explícita para o resumo e recuperar a posição da lista no regresso. Confirmar o comportamento em Carregamentos antes de o alterar.
- **Benefício** · Encontrar mais depressa o resultado da seleção.
- **Complexidade** · M. **Risco de regressão** · médio. Evitar deslocações em filtros automáticos e perda de foco.
- **Evidência RC1** · `88-lista.png` · `89-apos-selecao.png` · `MCar.png`

### 10 · P2 · Datas sem dados e cobertura dos gráficos

**Ambos · Gráfico diário, cockpit e utilização acumulada da bateria**

Ao navegar com setas, um dia sem leitura perde a data e os valores. «Tudo» pode coexistir com apenas 30 dias observados no gráfico. Na utilização acumulada, a cobertura está longe do título.

- **Proposta** · Manter a data e «Sem dados» no balão e no estado textual. Indicar «Últimos 30 dias observados» quando aplicável e aproximar a cobertura do título.
- **Benefício** · Distinguir uma lacuna de um zero e o intervalo visível do histórico inteiro.
- **Complexidade** · M. **Risco de regressão** · médio. Verificar lacunas, intervalos personalizados e período completo.
- **Evidência RC1** · `AX07-gap.png` · `105-ano-pro.png` · `59-Battery-lifetime-use.png`

### 11 · P2 · Escalas e interpretação das cores

**Avançado · Os meus gráficos e curva de consumo**

Potência em kW e velocidade em km/h partilham a escala. Na RC1 a curva apresentava dois tons sem chave visível e repetia a unidade no balão.

- **Proposta** · Identificar as séries com escala comum e unidades diferentes. Rever a indicação persistente da unidade e explicar os tons das barras, preservando a tabela. Reavaliar a legibilidade após a correção do recorte móvel.
- **Benefício** · Evitar comparar grandezas distintas pela altura ou inferir o significado das cores.
- **Complexidade** · M. **Risco de regressão** · médio. Testar outras combinações de séries, legendas e exportações.
- **Evidência RC1** · `100-tooltip.png` · `BM01-curve-tooltip.png`

### 12 · P2 · Distinguir cobertura parcial e intervalo pedido

**Avançado · Calculadora na curva pessoal de carga**

Os 20 minutos correspondem a 35,3–80%, enquanto os 49,9 kWh correspondem ao pedido de 20–80%. A nota fica longe dos resultados.

- **Proposta** · Agrupar o tempo com o intervalo coberto e identificar a energia pedida num bloco distinto. Manter o acesso pela curva e clarificar o rótulo do separador.
- **Benefício** · Evitar usar uma estimativa de tempo parcial para a carga completa.
- **Complexidade** · B–M. **Risco de regressão** · médio. Testar cobertura completa, parcial e ausente, potência manual e objetivo inválido.
- **Evidência RC1** · `83-parcial.png`

### 13 · P2 · Síntese e espaço disponível em monitor

**Avançado · O meu XPENG, custo de propriedade e Bateria**

Quatro métricas em coluna deixam largura vazia. A base de depreciação fica longe do total e a última fila da bateria parece incompleta.

- **Proposta** · Distribuir a síntese pela largura, identificar a base junto do total e ajustar a última fila em monitor.
- **Benefício** · Chegar mais cedo aos separadores e interpretar o custo com a respetiva base.
- **Complexidade** · M. **Risco de regressão** · médio. Preservar a ordem em móvel e a leitura de números extensos.
- **Evidência RC1** · `35-My-XPENG.png` · `63-Configurations-and-ownership-costs.png` · `33-Battery.png`

### 14 · P2 · Terminologia e formatos locais

**Ambos · Viagens, Início, Comparar e Replay**

«Viagens» e «Jornadas» aparecem na mesma vista. «Driver Cockpit», datas mês-dia, «/day» em PT e «1 journeys» em EN reduzem a consistência.

- **Proposta** · Usar dia/mês e «/dia» em PT. Corrigir o singular em EN. Explicar quando uma jornada reúne segmentos e preservar termos técnicos intencionais.
- **Benefício** · Evitar dúvidas sobre datas e sobre o significado de cada registo.
- **Complexidade** · B–M. **Risco de regressão** · baixo. Rever plurais, traduções e comprimento dos rótulos.
- **Evidência RC1** · `MVia.png` · `46-pt-pro.png` · `93-tabela.png` · `31-Replay.png`

### 15 · P2 · Importação e recuperação de um ZIP inválido

**Ambos · Entrada, guia e importação em móvel**

É preciso deslizar para chegar à primeira ação. O mesmo erro ZIP surge duas vezes e o segundo aviso é pálido. A importação válida seguinte recupera a sessão.

- **Proposta** · Encurtar o espaço vertical e deixar uma única explicação legível junto ao seletor, com orientação para tentar novamente e anúncio acessível.
- **Benefício** · Facilitar o primeiro uso e a correção de erros.
- **Complexidade** · M. **Risco de regressão** · médio. Verificar a ancoragem dos cinco passos do guia e o anúncio único do erro.
- **Evidência RC1** · `02-guia.jpg` · `95-inicio-mobile.png` · `96-falha.png`

## P3 · Preferência editorial opcional

### 16 · P3 · Peso das ações e redação das contagens

**Avançado · Os meus gráficos vazio e Insights**

Duas ações levam ao mesmo destino. Contagens como «42/8» exigem interpretar o mínimo. A preferência editorial não corresponde a um bloqueio observado.

- **Proposta** · Manter os dois acessos, reduzir a ênfase visual do segundo e testar «42 observações, mínimo 8».
- **Benefício** · Facilitar a leitura sem mudar a navegação.
- **Complexidade** · B. **Risco de regressão** · baixo. Verificar traduções e estados preenchidos.
- **Evidência RC1** · `37-My-charts.png` · `25-Insights.png`

## Ideias futuras

- **Your Year in Motion** e **Story of the Day**.
- Stories mensais e anuais.
- Visualizações opcionais do fluxo energético.
- Melhorias da experiência móvel e da acessibilidade, incluindo as situações descritas acima.

Estas ideias permanecem para avaliação futura. A inclusão no backlog não autoriza implementação nem fixa uma data de entrega.
