# Arquitetura de informação proposta

## Uma aplicação, dois modos

**Simples** responde às perguntas do proprietário e termina cada percurso com uma ação concreta. **Avançado** mantém a análise completa num espaço em que período, registo e unidade continuam à vista. A mudança de modo mantém os mesmos dados e cálculos. O período e o registo selecionado acompanham a mudança sempre que o destino os suporta. Para um ecrã sem equivalente em Simples, regressar a Avançado recupera o espaço que o utilizador deixou.

| Nível | O que se vê | Como se aprofunda |
|---|---|---|
| 1 · Essencial | Resultado principal, período, última atualização e ligações para tarefas frequentes | Um indicador, evento ou conclusão abre o espaço relevante |
| 2 · Contexto | Histórico, tendências, comparações, filtros e condições de utilização | Separadores locais, seleção na lista e acesso a medições |
| 3 · Técnico | Telemetria, cálculo, cobertura, exportações e ferramentas detalhadas | Separador técnico, página de análise ou área de dados dedicada |

O primeiro nível deve permitir identificar a resposta principal em cerca de dez segundos. A validação exige observação de utilizadores. Para já, é um objetivo de estrutura.

## Mapa de navegação

### Simples

| Entrada | Primeira resposta | Acesso a seguir |
|---|---|---|
| Visão geral | Quanto conduzi, consumi, carreguei e gastei no período. Autonomia estimada e uma observação suportada | Tendência, atividade recente, análise relacionada, estado dos dados |
| Viagens | Lista cronológica e resumo da viagem selecionada | Detalhe com consumo, mapa quando existe GPX e passagem para a telemetria avançada |
| Carregamentos | Sessões recentes, tipo de carga, energia e custo quando conhecido | Filtro AC/DC, detalhe da sessão e abertura do Charging Lab |
| Bateria | Autonomia e capacidade estimadas, acompanhadas da respetiva confiança | Histórico, utilização, condições observadas e simulador |
| O meu carro | Versão do veículo, cobertura dos dados, importação e backups | Definições, relatórios, lembretes, custos e ligações para ferramentas completas |

### Avançado

| Grupo | Espaços de trabalho | Primeiro nível do grupo |
|---|---|---|
| Visão geral | Dashboard, Insights, Destaques, Comparações | Resumo do período. Observações remetem para os dados que as explicam |
| Condução | Viagens, Dinâmica, Curva de consumo, Atividade, Replay | Histórico e detalhe visual. Curva, forças, eventos, CSV, mapa sincronizado, grupos e classificações têm pontos de entrada próprios |
| Energia | Carregamentos, Charging Lab, Bateria, Simuladores, Tendências | Histórico primeiro em Carregamentos. Curva pessoal AC/DC, comparação, preço, otimização, exposição da bateria e autonomia ficam em separadores ou destinos ligados |
| O meu XPENG | Pneus, Configurações, Custos, Manutenção, Impacto XOS | Estado e custo no período. Registos, fontes de custo, comparações, filtros e lembretes ficam nos respetivos espaços |
| Ferramentas | Os meus gráficos, Relatórios, Dados e qualidade | Criar/exportar análises, proteger/importar o histórico, examinar cobertura e verificar erros |

O mapa indica destinos, não obriga a novas rotas públicas nem a dividir cada linha numa página. Por exemplo, Charging Lab pode usar um único espaço de trabalho com separadores Curva, Comparar, Simulador e Estratégias. O histórico mantém um caminho direto. Qualidade liga a lacunas, alertas, cobertura e metodologia. Dados reúne importações, arquivos RAW, backups e exportações de histórico.

A pesquisa abre páginas e registos sem depender de um grupo já expandido. A barra lateral indica a página e o grupo ativos. O controlo de expansão de um grupo tem uma ação distinta da navegação para uma página. As ferramentas de pesquisa, importação e definições devem ser alcançáveis em todos os ecrãs.

## Estrutura por tarefa

- **Acompanhar o mês.** Uma linha de leitura liga distância, consumo, energia e custo a uma série diária. Se há cobertura insuficiente para comparar, manter visível a janela observada. Uma observação leva ao período e à métrica que a originaram.
- **Investigar uma viagem.** Em desktop, lista e detalhe coexistem enquanto houver largura útil para ambos. O detalhe começa por distância, duração, energia, consumo e velocidade. A telemetria tem separadores e marcador sincronizado. Em mobile, abrir o detalhe numa vista com «Voltar às viagens» e restauro da posição da lista. Quando existe GPS, manter ligação entre mapa, gráfico e hora. Sem GPS, o resumo e os gráficos continuam acessíveis.
- **Investigar um carregamento.** Filtro AC/DC junto da lista. No detalhe, percentagem inicial e final, duração, energia, eficiência e custo. Um caminho para comparar duas sessões, outro para prever tempo e custo com a curva ou a potência manual. Exportar junto da curva, do cenário ou do relatório a que o ficheiro se refere.
- **Interpretar a bateria.** Apresentar autonomia e capacidade estimadas com confiança e período. Histórico, metodologia, ciclos, exposição térmica e perdas em estacionamento entram em segundo nível. Informação técnica e lacunas de telemetria continuam consultáveis. A estimativa de software e a indicação do veículo têm rótulos distintos.
- **Gerir o histórico.** Mostrar cobertura, armazenamento local e cópia Drive em linhas legíveis. O estado de cada operação deve identificar o ficheiro e o próximo passo. Guardar um histórico, restaurar, rever RAW, consolidar CSV e exportar dados devem ter focos distintos, com o mesmo motor e contratos existentes.

## Interações e ecrãs

| Suporte | Padrão |
|---|---|
| 360–390 px | Navegação primária Simples, índice Avançado e formulários de uma coluna. Resumo da seleção antes do gráfico. Filtros rápidos disponíveis e filtros extensos numa folha inferior. |
| 768 px | Alternar painel único e lista/detalhe consoante a largura do conteúdo. Permitir orientação horizontal com um mapa e uma série legíveis. |
| 1024–1440 px | Barra de navegação persistente quando cabe. Duas colunas onde a seleção beneficia de estar ao lado dos dados. Ferramentas têm endereço ou estado de navegação identificável. |
| 1920 px | Largura de leitura limitada para texto e módulos simples. Usar largura adicional em comparações, mapas e espaços de telemetria. |

Menus, separadores e filtros usam nomes claros e estado selecionado percetível. O foco regressa ao controlo de origem ao fechar uma folha ou diálogo. O conteúdo técnico longo ocupa um espaço de trabalho, com navegação própria e sem bloquear o fluxo. Ações que mudam dados anunciam o resultado. Ações de leitura conservam o contexto ao regressar.

Nas visualizações, período e unidade devem estar explícitos. Pontos observados, interpolados e estimados têm forma ou padrão de linha distintos e legenda textual. Usar rótulos diretos, intervalos coerentes entre comparações e tabela acessível quando o valor exato interessa. Cor, por si só, não identifica AC/DC, estado da bateria ou uma série. Informações apresentadas no hover também devem poder ser acedidas por toque e teclado.

## Referências conceptuais

| Produto | Princípio observado | Aplicação ao XPENG Analytics |
|---|---|---|
| Apple Health | O resumo encaminha destaques e tendências para detalhe por categoria | Construir o Simples à volta de perguntas e conclusões demonstráveis, com caminho direto para a evidência. [Apple Support](https://support.apple.com/en-us/104997) |
| Tesla | A autonomia, os carregamentos e as estatísticas de custo têm destinos identificáveis na experiência do proprietário | Dar rapidamente acesso ao estado do veículo e à consulta de sessões. Usar a data da última leitura, pois o histórico é importado. [Tesla App Support](https://www.tesla.com/support/tesla-app?energy_redirect=true&redirect=no) |
| Linear | Navegação por grupos e possibilidade de ocultar entradas pouco utilizadas. Em mobile, os destinos frequentes podem ficar acessíveis na barra inferior | Organizar os espaços técnicos por intenção e manter ações comuns acessíveis. A personalização dos grupos pode ser avaliada mais tarde. [Linear Desktop](https://linear.app/changelog/2024-12-18-personalized-sidebar) · [Linear Mobile](https://linear.app/changelog/2026-01-22-customize-your-navigation-in-linear-mobile) |
| Stripe | O balanço liga o resumo por período à listagem categorizada de transações. A pesquisa conduz resultados diretamente aos registos | Manter período, filtros e critério de custo visíveis na passagem de resumo para tabela ou exportação. [Balance summary report](https://docs.stripe.com/reports/balance) · [Dashboard search](https://docs.stripe.com/dashboard/search) |
| Tessie | Saúde da bateria, histórico e ciclos são apresentados com referência e metodologia | Mostrar capacidade, alcance e exposição em contexto. O XPENG Analytics usa as fontes e fórmulas que já suporta, incluindo estimativas derivadas do histórico. [Battery Health](https://help.tessie.com/article/39-battery-health) |
| Polestar | Estado do veículo, carga e serviço formam percursos próprios na experiência digital automóvel | Usar um ponto de entrada centrado no veículo, com fotografia genérica autorizada ou gerada e elementos discretos. [Polestar digital experience, p. 32](https://investors.polestar.com/static-files/c5cb8f08-c618-4f38-a7a8-7c172a08b573#page=32) |

As referências são documentação e exemplos públicos. A auditoria principal diz respeito à aplicação XPENG Analytics. Não foram utilizadas imagens, marcas ou fontes dos produtos de referência nos protótipos.
