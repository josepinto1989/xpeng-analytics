# XPENG Analytics 3.0 · Validação da beta.22

## Abrir e experimentar

Abre a aplicação no [site beta](https://josepinto1989.github.io/xpeng-analytics-staging/) ou na [pré-visualização local](http://127.0.0.1:4198/) e importa um ZIP do XPENG ou um histórico `.xpeng`. O painel abre no último modo escolhido neste browser.

Usa outro perfil de navegador para experimentar o armazenamento local. O site beta e o oficial partilham a origem GitHub Pages e podem aceder ao mesmo histórico local e às mesmas preferências nesse perfil. Para testar escritas no Drive, usa uma conta de teste dedicada.

Consulta as [capturas comparativas](VISUAL_VALIDATION.md) para veres o resultado com a mesma amostra sintética.

Na pasta `web`, `pnpm dev --port 4174` arranca a aplicação local e a [galeria de componentes](http://127.0.0.1:4174/design-system.html). O [comparador aprovado](http://127.0.0.1:4196/design-lab/) requer o servidor independente `node design-lab/serve.mjs`, executado na raiz. A [baseline visual](AUDIT_VISUAL.md) identifica os ecrãs de 3.0.0-beta.19.

## Resultados

| Verificação | Evidência |
|---|---|
| Baseline | `9c73eab` confirmado no staging. Suite web, fase A, build, 4 testes Python e auditoria da árvore passaram na baseline. |
| Equivalência analítica | `node web/scripts/check-design-parity.mjs <caminho absoluto>` passou com um histórico sintético e com o histórico pessoal fornecido, lido no computador. 12 comparações coincidiram, bem como a disponibilidade de curvas, detalhes, consumo por velocidade, exposição e relatório. |
| Dados reais e desempenho | Na repetição final, abertura e snapshot em 230 ms na baseline e 210 ms no candidato. Pedido de um detalhe de viagem e sessões de carga AC/DC em 7,55 s e 8,25 s. Pico de RSS arredondado de 656 MiB em ambos. O ensaio anterior mediu 7,21 s e 6,84 s nos detalhes. Os dois ensaios mostram variação no tempo de detalhe. São medições locais em Node. |
| Suite do candidato | Suite web completa, `test:phase-a`, 4 testes Python e build beta. Os scripts das fases 18 e 20 já fazem parte da suite principal. A simulação Drive executa 99 pedidos mock. |
| Leituras do veículo | Teste de regressão com datas diferentes para SOC, autonomia indicada e odómetro, incluindo fusos horários, dados ausentes e zero válido. |
| Browser | Chrome, Edge e Firefox com desktop e largura móvel emulados. Chrome verificou adicionalmente 80 combinações entre 320 e 1920 px, incluindo 844 × 390 em paisagem. Percorreu os grupos avançados e testou a recuperação de um ZIP inválido, os cursores de mapa e elevação, o Replay a 10× e os ficheiros PDF e CSV. |
| Memória da interface | Heap JS em Chrome depois de recolha de lixo com o mesmo histórico sintético. Em MiB, baseline e candidato mediram 9,14 e 9,97 na visão geral, 10,06 e 10,81 nas viagens, 14,99 e 10,41 nos carregamentos, 14,58 e 9,29 na bateria. O teste mede o estado inicial de cada página. Visitar vários separadores pode conservar estados adicionais em memória. |
| Dependências de produção | `pnpm audit --prod --audit-level moderate` devolveu zero avisos conhecidos na data do teste. |
| Privacidade em browser | O teste sintético proíbe pedidos externos, verifica ausência de origens externas durante importação e análise e permite identificar apenas os mosaicos esperados quando o mapa é aberto. A implementação usa os mesmos Worker, armazenamento local, Drive e permissões. |
| Contraste do Design System | Nas combinações verificadas, texto comum a partir de 5,41:1 no tema claro e 5,92:1 no escuro. Foco a partir de 5,63:1 e 6,38:1. O contorno de controlos no claro ficou acima de 3:1 nas duas superfícies coloridas verificadas. |
| Restauro de edições | O ensaio sintético cobre agrupamento e notas de viagens, um gráfico diário editado e um lembrete concluído. Exporta e reabre o `.xpeng`, procura o grupo por nome, desagrupa e verifica os registos originais. |

As capturas de comparação usam apenas dados sintéticos. A comparação analítica conserva apenas resultados booleanos, disponibilidade e medições agregadas. O histórico real permanece no local original e é lido sem escrita.

## Checklist para validação manual

1. Abre o mesmo histórico que usavas. Em Simples, verifica o resumo de um período, a diferença para o período anterior e as datas das leituras no cartão do veículo.
2. Em Viagens, filtra e abre uma com GPS e outra sem GPS. Usa o gráfico para seguir o ponto no mapa. Abre a mesma viagem em Avançado e confirma que a seleção e o período continuam.
3. Em Carregamentos, testa AC e DC. Abre um registo, consulta o custo, muda para Laboratório e Curva pessoal. No simulador, experimenta 4,5 e 11 kW e exporta um cenário sintético AC ou DC.
4. Em Bateria, escolhe Estado da bateria, Simulador, Utilização, Estacionamento e Medições. Confirma que as estimativas indicam a base e que um valor em falta fica como indisponível.
5. Em O meu XPENG, abre Configurações e custos, Tarifários, Lembretes e Impacto das atualizações XOS. Em Ferramentas, verifica pesquisa, os teus gráficos, relatório, dados e qualidade.
6. Alterna tema, idioma, unidades e pressão. Usa Tab para chegar a **Ir para o conteúdo**, Escape para sair de **Definições** e as setas para percorrer resultados em **Pesquisa**. Em telemóvel, experimenta o botão **Fechar** da pesquisa.
7. Em ambiente de teste com dados sintéticos, adiciona outro ZIP, reimporta um duplicado, exporta e restaura um histórico. Experimenta o Drive com uma conta e um backup de teste.

O âmbito e a cobertura restante de cada funcionalidade estão na [matriz de preservação](FEATURE_PRESERVATION_MATRIX.md). A validação OAuth ao vivo requer uma conta dedicada de teste. Os ensaios em aparelhos físicos e Safari, a avaliação formal por leitor de ecrã e a revisão exaustiva de todas as séries e combinações de dados continuam por executar.
