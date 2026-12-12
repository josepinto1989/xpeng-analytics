# Arquitetura de experiência · XPENG Analytics

O dashboard lê a mesma sessão, período, unidades e cálculos nos dois modos. O Simples responde a perguntas sobre utilização e o Avançado organiza os mesmos registos e ferramentas em espaços de análise mais densos. Os resultados da importação mantêm-se na arquitetura atual de workers, armazenamento e processamento local.

## Navegação e profundidade

| Modo | Ponto de entrada | Caminho para explorar |
|---|---|---|
| Simples | Visão geral, Viagens, Carregamentos, Bateria e O meu carro | Resumo com período e fonte, detalhe do registo, depois análise contextual. Pode abrir a análise técnica diretamente quando o utilizador precisar. |
| Avançado | Visão geral, Condução, Energia, Veículo e Relatórios e ferramentas | O índice agrupa páginas com uma intenção comum. Usar registo selecionado, gráfico e tabela em proximidade, com separadores para ferramentas de uma área. |
| Comum | Pesquisa, dados e definições | Preservar destinos de pesquisa, retoma, importação, backup, atalho de teclado e tutorial a partir de qualquer área. |

O destino e o grupo ativo permanecem identificáveis. Uma mudança de modo mantém período, preferências e identificadores de registos compatíveis. Se a análise estiver apenas no Avançado, a volta ao Simples melhora a orientação sem perder o destino técnico guardado. A navegação reposiciona o conteúdo de uma nova página e o regresso a uma lista pode retomar a sua seleção. [Arquitetura de informação do estudo](design/INFORMATION_ARCHITECTURE.md)

## Percursos

- **Acompanhar o mês.** Destacar apenas uma leitura sustentada no período, dar a unidade e a data de referência, encaminhar para o resultado ou registo. Sem dados comparáveis, explicar o que falta observar.
- **Investigar uma viagem.** Manter o resumo e a telemetria do registo selecionado. Mostrar mapa apenas quando existe percurso. O gráfico sincroniza a hora e a posição no parecer de viagem e no mapa.
- **Investigar um carregamento.** Manter AC/DC, estado da bateria, energia, tempo, eficiência e custo próximos da sessão selecionada. Histórico, curva, comparação e simulador têm pontos de entrada distintos no mesmo espaço ou por ligação contextual.
- **Interpretar a bateria.** Apresentar estimativa, unidade, cobertura e metodologia. Separar a indicação do carro da estimativa de software. Dar acesso a histórico, exposição, ciclos, simulador de alcance e energia em estacionamento.
- **Proteger o histórico.** Cobertura, última importação, cópia local e Drive têm estados próprios. Importação incremental, RAW, restauro e exportação conservam o motor e as permissões existentes. As confirmações explicam a operação e o ficheiro afetado.

## Contratos de migração

1. Abrir o [inventário funcional](design/FUNCTIONAL_INVENTORY.md) e encontrar o contrato na [matriz de preservação](design/FEATURE_PRESERVATION_MATRIX.md).
2. Preservar caminhos de navegação, filtros, estado do registo, unidades e metadados. Manter cálculo, armazenamento e transformação fora dos componentes de apresentação.
3. Implementar a apresentação com os [tokens comuns](DESIGN_SYSTEM.md) e o menor número de pontos de entrada necessários para chegar a cada tarefa.
4. Verificar com a mesma amostra, configurações e período antes e depois. Registar estado, resultado e limitações da validação na matriz.

Em produção e staging, as comunicações de rede continuam associadas às integrações já existentes e aos seus controlos. A análise, a importação, os cruzamentos e a extração de ficheiros correm no dispositivo. A galeria funciona com dados de demonstração. Para a validação, usar dados sintéticos na documentação e CI. Ficheiros pessoais, quando autorizados, ficam no dispositivo, fora do checkout e dos artefactos, incluindo as capturas.
