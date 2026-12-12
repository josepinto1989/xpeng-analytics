# XPENG Analytics 3.0 · Validação da beta.20

## Abrir e experimentar

Abre a aplicação na [pré-visualização local](http://127.0.0.1:4198/) e importa um ZIP do XPENG ou um histórico `.xpeng`. O painel abre no último modo escolhido neste browser. A galeria de componentes também pode ser aberta [localmente](http://127.0.0.1:4198/design-system.html).

Consulta as [capturas comparativas da beta.20](VISUAL_VALIDATION.md) para veres o resultado com a mesma amostra sintética.

Na pasta `web`, `pnpm dev --port 4198` arranca a aplicação local. O [comparador aprovado](http://127.0.0.1:4196/design-lab/) requer o servidor independente `node design-lab/serve.mjs`, executado na raiz. A [baseline visual](AUDIT_VISUAL.md) identifica os ecrãs de 3.0.0-beta.19.

## Resultados

| Verificação | Evidência |
|---|---|
| Baseline | `9c73eab` confirmado no staging. Suite web, fase A, build, 4 testes Python e auditoria da árvore passaram na baseline. |
| Equivalência analítica | `node web/scripts/check-design-parity.mjs <caminho absoluto>` passou com um histórico sintético e com o histórico pessoal fornecido, lido no computador. 12 comparações coincidiram, bem como a disponibilidade de curvas, detalhes, consumo por velocidade, exposição e relatório. |
| Dados reais e desempenho | Abertura e snapshot em 240 ms na baseline e 220 ms no candidato. Pedido de um detalhe de viagem e sessões de carga AC/DC em 7,21 s e 6,84 s. Picos de RSS arredondados de 688 MiB e 656 MiB em processos Node separados. É uma execução local dos dois, sem informação pessoal e sem medição de framerate, tempos de importação ZIP ou RAM em telemóvel. |
| Suite do candidato | Suite web completa, `test:phase-a`, 4 testes Python e build beta. Os scripts das fases 18 e 20 já fazem parte da suite principal. A simulação Drive executa 99 pedidos mock. |
| Browser | Chrome, Edge e Firefox com desktop e largura móvel emulados. Chrome verificou adicionalmente 70 combinações entre 360 e 1920 px, incluindo 844 × 390 em paisagem, e percorreu os grupos avançados e o regresso ao relatório após mudar de modo. |
| Memória da interface | Heap JS em Chrome depois de recolha de lixo com o mesmo histórico sintético. Baseline/candidato em MiB: visão geral 9,14/9,97, viagens 10,10/10,88, carregamentos 14,98/10,40, bateria 14,58/9,29. O teste mede o estado inicial de cada página. Visitar vários separadores pode conservar estados adicionais em memória. |
| Dependências de produção | `pnpm audit --prod --audit-level moderate` devolveu zero avisos conhecidos na data do teste. |
| Privacidade em browser | O teste sintético proíbe pedidos externos, verifica ausência de origens externas durante importação e análise e permite identificar apenas os mosaicos esperados quando o mapa é aberto. A implementação usa os mesmos Worker, armazenamento local, Drive e permissões. |

As capturas de comparação usam apenas dados sintéticos. A comparação analítica conserva apenas resultados booleanos, disponibilidade e medições agregadas. O histórico real permanece no local original e é lido sem escrita.

## Checklist para validação manual

1. Abre o mesmo histórico que usavas. Em Simples, verifica o resumo de um período, a diferença para o período anterior e as datas das leituras no cartão do veículo.
2. Em Viagens, filtra e abre uma com GPS e outra sem GPS. Usa o gráfico para seguir o ponto no mapa. Abre a mesma viagem em Avançado e confirma que a seleção e o período continuam.
3. Em Carregamentos, testa AC e DC. Abre um registo, consulta o custo, muda para Laboratório e Curva pessoal. No simulador, experimenta 4,5 e 11 kW e exporta um cenário sintético AC ou DC.
4. Em Bateria, escolhe Estado da bateria, Simulador, Utilização, Estacionamento e Medições. Confirma que as estimativas indicam a base e que um valor em falta fica como indisponível.
5. Em O meu XPENG, abre Configurações e custos, Tarifários, Lembretes e Impacto das atualizações XOS. Em Ferramentas, verifica pesquisa, os teus gráficos, relatório, dados e qualidade.
6. Alterna tema, idioma, unidades e pressão. Em telemóvel, abre e fecha Definições e confirma que consegues chegar ao primeiro e último destino.
7. Em ambiente de teste com dados sintéticos, adiciona outro ZIP, reimporta um duplicado, exporta e restaura um histórico. Usa Drive apenas se quiseres validar com uma conta ou um backup de teste.

O âmbito e a cobertura restante de cada funcionalidade estão na [matriz de preservação](FEATURE_PRESERVATION_MATRIX.md). A validação OAuth ao vivo, aparelhos físicos e a avaliação formal por leitor de ecrã dependem dos ambientes disponíveis.
