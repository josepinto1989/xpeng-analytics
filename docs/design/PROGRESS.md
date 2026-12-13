# Registo de progresso · 12 de dezembro de 2026

## Ponto de partida

- Baseline de staging `9c73eab`, versão `3.0.0-beta.19`. A revisão visual anterior tem três ficheiros modificados no checkout original. O trabalho anterior fica intacto.
- Branch local `codex/3.0-product-design`, ligada à conversa por um worktree separado.
- Baseline concluída numa sessão anterior. `pnpm test`, `pnpm test:phase-a`, build, 4 testes Python e auditoria de 192 ficheiros passaram.
- A aplicação local foi observada com `synthetic-roundtrip.xpeng`. As capturas inspecionadas estão em `design-lab/evidence`. A execução da baseline foi reutilizada.
- Já concluídos antes de retomar. Dados e vistas dos protótipos, arquitetura de informação e plano de implementação.
- Concluídos na retoma. Auditoria técnica, inventário, matriz de preservação, conceitos, página de comparação, três layouts e controlo de tema, idioma, modo e unidades.

## Iterações do protótipo

| Iteração | Decisão e consequência |
|---|---|
| Estrutura | Quatro ecrãs e o mesmo histórico. Em A vê-se primeiro o veículo, em B a leitura do período e em C os indicadores e a área de análise. O seletor mantém a posição lógica, mesmo ao trocar de proposta. |
| Identidade | Reutilizar o SUV genérico do projeto em A, usar superfícies mais abertas em B e painéis mais compactos em C. As três têm tokens claros e escuros. |
| Interação | Introduzir seleção de registos, filtros AC/DC, comparação, percurso ligado ao relógio da viagem, formulários de carga e autonomia e preferências acessíveis por teclado. |
| Autocrítica | O teste encontrou duração em branco devido aos nomes dos campos da curva sintética. Alinhá-los com o contrato de cálculo existente. Mostrar valor exato perto da leitura automática, distinguir períodos sem comparação suficiente e libertar observadores quando o ecrã muda. |
| Refinamento | Separar as séries com legendas e traço descontínuo, acrescentar contexto técnico no Avançado, compactar os controlos em telemóvel e colocar capturas reais no comparador. |

## Validação executada

- Baseline e comandos completos na [auditoria técnica](AUDIT_TECHNICAL.md). Evidência renderizada e âmbito de observação na [auditoria visual](AUDIT_VISUAL.md).
- Protótipos no navegador integrado. Os quatro ecrãs das três propostas abriram em 360, 390, 768, 1024, 1440 e 1920 px, mais 844 × 390 em paisagem. 84 combinações na ronda responsiva, sem transbordo horizontal do documento.
- Testes interativos com clique e teclado. Percurso com alteração de hora e marcador, viagem sem mapa, tabela técnica com 29 amostras, filtros AC e DC, ambas as curvas, seleção da sessão de comparação, evidência de capacidade no Avançado, exposição térmica, ciclos, simulador de autonomia e alteração do tema, idioma e unidades. Escape fechou o diálogo e devolveu o foco ao botão.
- Cenário sintético de 20% a 80%. Curva DC com limite de 150 kW, 25 min. Curva AC com limite de 11 kW, 292 min. Potência fixa AC de 11 kW, 281 min. À potência fixa de 11 kW, 51,6 kWh da rede correspondem a cerca de 281 min.
- As capturas principais e mobile usam o mesmo período de 30 dias. Os temas alternativos e os três detalhes estão ligados no [índice](README.md).

## Limites identificados no estudo

- O percurso do estudo é um esquema sintético. O laboratório funciona em loopback, sem dependências de rede e sem importação, cópias Drive, autenticação ou exportações reais. A matriz cobre essas operações para a futura migração.
- A verificação responsiva usou dimensões emuladas e um navegador integrado. A revisão de contraste, leitor de ecrã, Firefox/Safari e aparelhos reais, mais medições em histórico longo, permanece como critério de implementação.
- Depois da escolha visual, ficaram definidos o plano de migração e a repetição dos testes de equivalência. A execução está registada abaixo.

## Implementação aprovada

O estudo foi fechado em `132a3c9`. O proprietário aprovou B para Simples, C para Avançado e a identidade automóvel de A nos dois. A aplicação em staging foi confirmada em `9c73eab`, base da comparação. Mantém-se o checkout separado `codex/3.0-product-design` e as alterações preexistentes na cópia original.

| Fase | Progresso desta etapa |
|---|---|
| 1 · Design System | Tokens, componentes React, temas, galeria, documentação de design e arquitetura e regras em `AGENTS.md`. |
| 2 · Estrutura | Grupos Avançados, modo visível em mobile, atalhos, foco de navegação, diálogo nativo de definições, progresso e ajuda contextual. |
| 3 · Simples | Visão geral com observação, resumo, gráfico e atividade recente. Viagens com SOC observado, carregamentos com atalhos para ferramentas, bateria com acesso ao simulador e O meu carro com leituras. |
| 4 · Avançado | Carregamentos separados em Histórico, Custos, Análise, Laboratório e Curva. Bateria em Estado, Autonomia, Utilização, Estacionamento, Medições e Configuração. Dinâmica, Curva de consumo e O meu XPENG com vistas próprias. Impacto XOS agora em O meu XPENG, ligado de Tendências. |
| 5 · Veículo | Componente de leituras datadas reutilizado nos dois modos. A imagem é o SUV ilustrativo já incluído. A autonomia indicada mantém o rótulo próprio. |
| 6 · Paridade | 12 verificações iguais antes/depois com histórico sintético e pessoal. Suite web, fase A, Python, build e auditoria de dependências executados. |
| 7 · Refinamento | Comparação renderizada com dados sintéticos. Ajustes ao destaque quando falta comparação e à hierarquia de telemetria/custos. A matriz mantém a cobertura restante por módulo. |
| 8 · Candidato | Beta.20 no site de staging, commit `d72a2c1`. Quality e GitHub Pages concluídos com sucesso. A aplicação oficial depende de autorização expressa. |
| 9 · Revisão final | Beta.21 corrige a origem temporal das leituras no cartão do veículo, melhora o contraste dos controlos claros e atualiza os guias EN/PT. |
| 10 · Acessibilidade e restauro | Beta.22 usa diálogo nativo na pesquisa, com botão Fechar e seleção por teclado. O atalho de foco sobrepõe-se ao aviso beta. Os testes cobrem histórico editado, PDF, CSV e largura de 320 px. |

O Design System está no commit `287c042` e a migração de interface em `89ef588`. Os testes da beta.21 passaram em Chrome, Edge e Firefox com desktop e largura móvel emulados. A ronda adicional de Chrome verificou 70 combinações, recuperou de um ZIP inválido, validou a sincronização do gráfico com o mapa e a elevação, percorreu o Replay a 10×, editou um gráfico pessoal e descarregou o Relatório. As medições de heap e os limites de cobertura por funcionalidade constam do guia e da matriz.

O commit `b40caee` reúne o candidato beta.21. Quality e Deploy GitHub Pages concluíram com sucesso em staging. A repetição da paridade no histórico pessoal confirmou as 12 verificações. O site beta e o oficial usam a mesma origem GitHub Pages. Para isolar um teste de armazenamento local, usar um perfil diferente de navegador. A separação da origem e uma eventual migração de históricos exigem uma decisão explícita sobre os dados já guardados.

A beta.22 foi registada em `4209f65`. O teste local cobre a pesquisa acessível, 80 combinações de largura e ecrã, o ciclo completo de dados editados num `.xpeng` sintético e as exportações. A inspeção da captura encontrou o título parcialmente atrás do aviso beta ao usar o atalho para o conteúdo. A correção mantém o foco no painel sem deslocar o título para trás do aviso. A validação formal com leitor de ecrã, a conta OAuth de teste e os ensaios em aparelhos físicos ficam assinalados no guia e na matriz.

## Refinamento a partir do feedback do proprietário

- Baseline beta.22 em `df90885`. `5857ad6` cobre datas no gráfico Simples, período completo, microinterações, seleção de veículo em Definições, comparação de capacidade útil e protótipos separados. `d595eae` cobre expansão, Definições e Destaques sem sair da página.
- Validação unitária da capacidade verificou comparação acima de 100%, ausência de referência verificada e a diferença absoluta e relativa. O teste de cobertura comprovou limite do período personalizado, dias sem dados e soma de intervalos longos.
- O motor de cargas tem um ensaio separado de paridade antes/depois. As capturas e os protótipos usam apenas dados sintéticos. Os ensaios de desempenho com histórico pessoal devolveram apenas tempos agregados.
- As 12 verificações de paridade passaram após a alteração da leitura de cargas. Mediana a frio de 1.596 para 511 ms no detalhe da sessão e 1.453 para 493 ms na preparação do mês AC. O cálculo da curva já resumida ficou em cerca de 0,6 ms. As medições são locais e descrevem a amostra testada.
- `5a19baf` regista a otimização de leitura, os filtros e os estados de carregamento. As alterações visuais foram verificadas com dados sintéticos. Fluxo energético e História do mês têm página independente. No armazenamento do mesmo perfil, mantém-se o limite de isolamento de origem documentado para staging.
- `f117733` inclui guia, matriz, capturas e testes do candidato. `5de0490` corrige a narrativa de meses estáveis no protótipo. Quality e GitHub Pages passaram nos dois. Confirmei a beta.23 e o seletor de mês no site de staging. A última revisão acrescenta marcadores a leituras isoladas em períodos com lacunas e termina a espera dos gráficos de carga se o Worker falhar sem resposta. A falha fica apenas no estado da interface para preservar o histórico e as medições já lidas.

### Continuidade

Abrir `pnpm --dir web dev --port 4174` para a aplicação e galeria e `node design-lab/serve.mjs` para o estudo. A pré-visualização da build beta usa 4198. A regressão de browser reutiliza `web/scripts/check-phase-a-browser.mjs`, uma instalação local de Playwright apontada por `XPENG_PLAYWRIGHT` e a build da baseline em `tmp/phase-a-baseline`. O comando da paridade recebe um caminho absoluto externo ao repo. O próximo passo é a validação manual do candidato no staging, seguindo as lacunas assinaladas na matriz. [Resultados, limites e checklist](CANDIDATE_VALIDATION.md).

## 13 de dezembro de 2026 · Auditoria RC.1 em curso

Base aprovada `b0a69fb`. Âmbito congelado. Sem promoção, tag ou publicação de conteúdos de lançamento.
- Testes locais com históricos sintéticos v1 e v2 no Chrome, incluindo substituição inválida, seguida de novo ZIP. O histórico de sessão mostra o ZIP original, não o nome do ficheiro de restauro. Corrigida a expectativa do teste local.
- Preservação do worker ativo até validar a substituição, verificação do resumo e dos blocos comprimidos, preservação de GPS na reconstrução RAW. A cobertura declarada por datas não é suficiente. Verificar os tempos e as leituras existentes antes de substituir a cópia.
- Próximos controlos identificados na retoma: cálculos e unidades, cache da atualização real, teclado no tutorial, builds e navegadores, privacidade e documentação. As conclusões da beta acima referem-se apenas ao estado anterior.

### Fecho dos bloqueios técnicos

- `05a7f10` conserva a sessão em erros de substituição. A reposição RAW exige os instantes e as leituras existentes por família. GPS e o corte escolhido viajam com a reconstrução.
- `db20b60` verifica os comprimentos ZIP e processa um texto GPS de cada vez. `274f712` corrige conversões, custo, comparação e mediana. `eff820e` torna o guia modal e melhora os avisos.
- Com um dia de 100 km e 20 kWh e outro de 100 km sem energia, a média ficava em 10. Com a correção passam a contar os pares completos, mantendo a distância total de 200 km. A mesma regra aplica-se à eficiência. Testes das comparações mensal, sazonal e por período incluídos.
- Ensaios de atualização com o mesmo perfil e porta revelaram uma espera sem limite na leitura do teste do IndexedDB após as outras suítes. O ensaio isolado passou. O teste passa a correr primeiro e inclui limite de tempo e verificação de cache efetiva. Não é uma migração do armazenamento do produto.
- Retiradas referências a caminhos locais de capturas antigas em `design-qa.md`. A documentação de lançamento e a nova galeria ficam em commits locais após o código de staging. Produção permanece na versão 2.8.0.
