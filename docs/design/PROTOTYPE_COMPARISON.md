# Comparação das propostas

As três propostas usam o mesmo histórico sintético. Esta avaliação de 0 a 10 exprime o juízo da revisão de design, com base nos percursos de visão geral, viagens, carregamentos e bateria. A soma ponderada ajuda a expor as prioridades. A preferência do proprietário e a facilidade de utilização por novos utilizadores ainda carecem de validação.

| Critério | Peso | A · Automóvel | B · Pessoal | C · Analítica |
|---|---:|---:|---:|---:|
| Qualidade visual e acabamento | 20% | 8,3 | 8,5 | 8,2 |
| Clareza e hierarquia da informação | 20% | 7,8 | 9,0 | 8,1 |
| Navegação e facilidade de utilização | 15% | 7,8 | 8,6 | 8,5 |
| Visualização de dados | 15% | 7,8 | 8,0 | 8,8 |
| Experiência mobile | 10% | 7,3 | 9,0 | 7,4 |
| Experiência desktop avançada | 10% | 7,3 | 7,5 | 9,0 |
| Identidade própria | 5% | 8,7 | 8,0 | 7,9 |
| Acessibilidade | 5% | 7,5 | 8,1 | 7,8 |
| **Total ponderado** | **100%** | **7,83** | **8,45** | **8,28** |

## Evidência e compromissos

**A · Automotive Premium.** O SUV, o contraste escuro inicial e a autonomia estabelecem logo qual é o veículo e o seu estado. É a identidade automóvel mais reconhecível. No telemóvel, a presença visual do carro alonga o percurso até às métricas do período. No Avançado, é preciso conter o destaque inicial para a lista e o gráfico continuarem disponíveis com pouco scroll. Migração de complexidade média. Pode evoluir como camada visual da apresentação do veículo e dos estados de energia. [Desktop](../../design-lab/evidence/a-desktop.jpg) · [Mobile](../../design-lab/evidence/a-mobile.jpg)

**B · Personal Intelligence.** A observação do período abre a página, apoiada pelo resumo, pela tendência e pela cobertura. A leitura de uma pergunta por vez e o espaço entre secções favorecem o toque e os ecrãs estreitos. Em desktop, analisar vários cruzamentos exige deslocar-se entre mais secções. O risco é dar demasiado destaque a observações com pouca evidência. Migração de complexidade média, centrada em reordenar percursos e manter consistentes as regras de contexto de cada conclusão. Pode evoluir com novos destaques verificáveis. [Desktop](../../design-lab/evidence/b-desktop.jpg) · [Mobile](../../design-lab/evidence/b-mobile.jpg)

**C · Professional Analytics.** A navegação lateral, o registo compacto e a zona de contexto contígua reduzem a distância entre histórico e análise. É a proposta que melhor aproveita a largura para ler métricas e trabalhar com gráficos. Em mobile, o contexto lateral muda de posição e as etiquetas precisam de se manter claras quando o conteúdo deixa de caber lado a lado. Migração de complexidade média a alta, dada a coordenação entre seleção, filtros, histórico de navegação e componentes diferidos. Tem margem para crescer com novos espaços de análise. [Desktop](../../design-lab/evidence/c-desktop.jpg) · [Mobile](../../design-lab/evidence/c-mobile.jpg)

As 84 verificações de largura cobriram os quatro ecrãs das três propostas, em sete tamanhos, sem transbordo horizontal do documento. A revisão também incluiu percursos de teclado. As notas de acessibilidade são preliminares. A conformidade exige verificação adicional com leitores de ecrã, zoom, contraste e tecnologias de apoio. A preservação funcional e a privacidade continuam a depender da validação própria na fase de implementação.

## Recomendação

Usar **B para Simples**, **C para Avançado** e **o tratamento do veículo de A como elemento comum**. Em Simples, colocar a leitura do período antes do detalhe, com um caminho direto até à evidência. Em Avançado, manter seleção, gráfico e contexto próximos em desktop. Usar a identidade automóvel no cabeçalho do veículo e nos estados de bateria e carga, em proporções ajustadas ao espaço disponível. Para validar a escolha, comparar primeiro Visão geral e Viagens nas três propostas e, depois, repetir uma simulação de carregamento em desktop e em mobile.
