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

## Limites e próximos passos

- O percurso do estudo é um esquema sintético. O laboratório funciona em loopback, sem dependências de rede e sem importação, cópias Drive, autenticação ou exportações reais. A matriz cobre essas operações para a futura migração.
- A verificação responsiva usou dimensões emuladas e um navegador integrado. A revisão de contraste, leitor de ecrã, Firefox/Safari e aparelhos reais, mais medições em histórico longo, permanece como critério de implementação.
- Depois da escolha visual, confirmar a hierarquia dos dois modos, abrir a primeira fatia do plano e repetir os testes de equivalência do histórico antes de qualquer publicação.

## Condição para implementação

A primeira entrega termina com os protótipos locais para escolha visual. O design system formal, a galeria de componentes e a migração integram a etapa posterior à aprovação.
