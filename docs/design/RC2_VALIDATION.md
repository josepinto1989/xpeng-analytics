# XPENG Analytics 3.0.0-rc.2 · Validação das correções visuais

**14 de dezembro de 2026 · Apenas staging.** A referência da auditoria é `fd1b762322de55364b83442da640f081329d677f`. O código da aplicação da RC2 ficou em `e358b49`, com a última regressão de curva em `f0ef0ac`. O identificador do candidato publicado deve ser confirmado pelo checkout do workflow Pages. Não se alteraram a produção, o formato dos históricos, o armazenamento, a integração Drive ou os motores de análise. As alterações aos resultados de apresentação estão descritas nas [notas da RC2](../RELEASE_NOTES_3.0.md).

## Resultado por problema

| Caso | RC1 | RC2 e evidência |
|---|---|---|
| P1.1 · Sentido e interpretação | O painel escolhia a seta pela avaliação. | Distância ↑ +23,1% a 30 dias e ↓ −46,5% a sete dias, ambas neutras. O custo ↑ +86,7% foi marcado desfavorável, ↓ −38,4% favorável. Os sinais e os textos continuam inteligíveis sem cor. Zero exato fica sem seta. Para diferenças inferiores a 0,1%, o limite acompanha a direção. Sem referência válida não há percentagem. |
| P1.2 · Unidades | Na mesma vista imperial, o título descrevia +2,8% de consumo e a legenda −3% em mi/kWh. | O consumo em kWh/100 km aumenta 2,8%. A eficiência em mi/kWh diminui 2,7%. A sete dias o consumo cai 1% e a eficiência sobe 1%. A mudança de unidade e o regresso mantiveram coerentes as frases, rótulos, valores e indicadores. |
| P1.3 · Curva pessoal de consumo | Sete de nove barras visíveis a 360 px e oito a 390 px ao abrir a comparação. | Nove de nove nas duas larguras. Aos 360 px, largura do gráfico de 257 px nos quatro estados. Última faixa 110–120 km/h acessível, com 20,6 kWh/100 km. Em imperial, 68–75 mph e 3,02 mi/kWh. |
| P1.4 · Texto em fundo claro | Cinco amostras abaixo de 4,5 para 1. | Cinco amostras acima do limiar após reutilizar os tokens de texto secundário e de erro. As amostras de controlo no tema escuro mantêm o contraste anterior. |

O cálculo é efetuado sobre valores não arredondados. Para consumo anterior A e atual B positivos, a mudança métrica é 100 × (B / A − 1). A mudança em mi/kWh é 100 × (A / B − 1). Por exemplo, de 20 para 15 kWh/100 km a diminuição do consumo é 25% e o aumento da eficiência é 33,33%. Não há opções km/kWh ou kWh/100 mi nos dois sistemas de unidades da aplicação. Os ficheiros de intercâmbio da curva conservam os campos canónicos e unidades documentadas. A exportação gráfica segue a unidade apresentada.

## Contraste

Chrome 159.0.8154.58, 1440 × 900 CSS, janela de 30 dias, cenário de 45 viagens sem tarifas. Leitura de cor de primeiro plano calculada pelo navegador e cor dominante do fundo na área do texto em PNG. Nas superfícies em gradiente, o resultado é local. Valores calculados por luminância relativa sRGB, com arredondamento apenas na apresentação.

| Amostra | Cor clara anterior → atual | Fundo medido | RC1 clara | RC2 clara | Escuro RC1 e RC2 |
|---|---|---|---:|---:|---:|
| Período | #708681 → #52635d | #f3f7f5 | 3,59 | 5,89 | 9,46 |
| Subtítulo do cockpit | #647b77 → #52635d | #f3f7f5 | 4,19 | 5,89 | 9,46 |
| Variação desfavorável | #bd5948 → #9e362c | #f3f7f5 | 4,15 | 6,44 | 7,15 |
| Sem comparação | #718782 → #52635d | #edf5f2 | 3,45 | 5,74 | 9,46 |
| Pressões dos pneus | #718782 → #52635d | #ffffff | 3,83 | 6,36 | 8,30 |

Referência para texto corrente de [4,5 para 1 nas WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). No tema claro mediram-se também normal 4,98, ponteiro 4,58, foco 4,98, contorno 6,12, selecionado 5,52, variação favorável 5,42, legenda mínima 5,58 e texto do balão do cockpit entre 5,74 e 15,06. O controlo inativo foi registado à parte, sem aplicar o limiar do controlo ativo. O erro principal de ZIP mediu 13,32. A repetição secundária manteve 1,44 e permanece documentada como [P2 15](BACKLOG_3.1.md). O teste regista esta falha e impede agravamento. Não há certificação global de conformidade.

## Âmbito dos ensaios

- **Regressão funcional.** Quatro testes Python, 36 programas da suite web incluindo o novo teste de indicadores, comandos phase18, phase20 e phase-a aprovados. Os dois primeiros também integram a suite web. Testes de PDF em PT e EN, métrico e imperial, incluindo unidades, coordenadas desenhadas e lacunas. Não se verificou visualmente cada página impressa.
- **Indicadores.** Dezasseis combinações de PT-PT e EN, claro e escuro, métrico e imperial, 7 e 30 dias. Cada uma percorreu os dois modos. O ensaio incluiu A/B de 30 dias, regresso a métrico e janela integral sem período anterior. Dois conjuntos artificiais, com e sem preços. Nos testes unitários, referências nulas, zero, valores negativos, arredondamento, ausência de leituras, anomalias e limiar mensal.
- **Curva.** Quatro combinações de idioma, tema e unidade em 320, 360, 375, 390, 414, 768, 1024, 1440 e 1920 px. Nove bandas provenientes de 388 troços no cenário da auditoria. Com a comparação fechada, aberta, após importar e depois de fechar, nenhuma faixa ficou cortada e não houve excesso horizontal no painel nem no documento. Mais dois casos a 320 px com uma e 19 bandas. Total de 38 casos de dimensão e 152 estados geométricos por execução. O gerador incorporado também reproduziu as verificações com 27 troços em nove bandas.
- **Interações.** Verificadas primeira e última faixas, toques consecutivos nas nove faixas a 360 px em PT e EN imperiais, deslocação com setas e Escape em métrico, sobreposição e contenção dos eixos, nome de ficheiro longo, JSON com a própria curva a zero, referência parcial incluindo 499,99 e zero, filtros sem dados, intervalo inválido e recuperação. CSV e JSON conferidos em conteúdo e número de bandas, SVG em unidades e número de pontos e PNG por assinatura. O balão escuro de toque apresentou texto #ebf6f0 sobre #1b2926.
- **Navegadores e build.** Percursos gerais da suite em Chrome, Edge e Firefox com larguras de monitor e móvel. Em Chrome, 80 combinações gerais de página e largura. Após os ajustes finais de toque, balão e largura mínima, a matriz específica de curva correu em Chrome. Builds otimizados de produção e beta concluídos. A configuração de produção foi apenas compilada localmente.
- **Limites.** Dados sintéticos e perfis temporários. Sem testes em equipamentos físicos, Safari, leitor de ecrã, ampliação real a 200%, conta Drive, históricos pessoais ou serviços de produção. Os resultados da auditoria visual da RC1 continuam identificados como históricos. Não se reclassificou a aplicação nem se iniciou a auditoria técnica independente.

## Reprodução

Na raiz, executar `python scripts/audit_public_tree.py` e `python -m unittest discover -s tests -v`. Na pasta web, instalar pelo lockfile, executar `pnpm test`, `pnpm test:phase-a`, `pnpm test:phase18` e `pnpm test:phase20`, depois `pnpm build` com `VITE_RELEASE_CHANNEL=beta`. Para os ensaios específicos usar Playwright local com Chromium, configurando `XPENG_PLAYWRIGHT` e `XPENG_CHROME_PATH` se necessário.

- `node scripts/check-rc2-indicators.mjs`
- `node scripts/check-rc2-curve.mjs`
- `node scripts/check-rc2-contrast.mjs`, com `XPENG_RC1_DIST` opcional para a comparação entre distribuições.

Os scripts geram dados artificiais por omissão. Os ensaios com as referências adicionais da auditoria usaram apenas os ficheiros sintéticos do dossier local. A suite geral `pnpm test:browser` requer as distribuições de referência descritas no respetivo script. O histórico de execução, as capturas e os relatórios pormenorizados permanecem fora da aplicação publicada. Não há dependências novas em produção.

## Preservação

As 11 P2 e a P3 permanecem no [backlog de 3.1](BACKLOG_3.1.md). Não se alteraram os destinos, os fluxos de cópia, as permissões, os formatos, o cartão do veículo nem a navegação entre modos. A autorização abrange apenas [staging](../STAGING.md).
