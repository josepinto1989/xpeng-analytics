# Design System · XPENG Analytics

O modo Simples começa por uma leitura contextual seguida dos indicadores essenciais. O Avançado aproxima histórico, filtros, registo ativo e análise. Ambos usam a mesma escala visual e um tratamento automóvel discreto para a última leitura conhecida do veículo.

## Referência e componentes

- [Galeria local](http://127.0.0.1:4174/design-system.html), ao correr `pnpm dev` na pasta `web`. A galeria usa dados sintéticos e permite experimentar tema, idioma, métricas, gráficos, edição, estados, separadores e diálogo. A build do site usa a sua entrada habitual.
- [Tokens e padrões CSS](../web/src/product-design/design-system.css) e [componentes React](../web/src/product-design/Primitives.jsx). Importar os estilos uma vez na entrada da aplicação. Os tokens estão no âmbito `.product-theme` e seguem a preferência existente `data-theme` do documento.
- [Estudo de design aprovado](design/README.md) e [arquitetura de experiência](UX_ARCHITECTURE.md).

## Identidade e escala

| Elemento | Convenção |
|---|---|
| Marca | Usar o ícone local XPENG Analytics no cabeçalho, ao lado do nome. Preservar proporção, espaçamento e texto alternativo conforme o contexto. |
| Veículo | Usar recurso local de licença conhecida. Um SUV ilustrativo é genérico. Identificar versão apenas com configuração do utilizador ou indicação observada. Mostrar a data da última leitura junto aos valores. |
| Superfícies | Fundo neutro suave, área de trabalho branca no claro e verde mineral escuro no escuro. Separar grupos por alinhamento, distância ou uma linha. Reservar caixa para uma área de trabalho ou informação que precisa de autonomia visual. |
| Cor | Verde para seleção e ações principais. Azul para informação, âmbar para atenção, vermelho para erro. Texto e estado acompanham sempre a cor. Usar `--pd-*` nos componentes novos e os alias da aplicação durante a migração de CSS antigo. |
| Tipo | Fonte do sistema, rótulo de 0,875 rem, corpo de 1 rem e subtítulo de 1,125 rem. Nas leituras, títulos e números fluidos, com algarismos tabulares em métricas e tabelas. Unidades secundárias visualmente e legíveis. |
| Espaço | Escala em múltiplos de 0,25 rem. Usar alinhamento de bordas entre cabeçalho, filtros e dados. Limitar a largura de textos longos e aproveitar espaço adicional para gráficos, mapas e comparação. |
| Interação | Alvo preferencial de 44 × 44 px em toque, foco de 3 px visível, transição curta de 150 ms para cor e estado. Respeitar preferência de movimento reduzido. |

## Padrões

| Padrão | Uso |
|---|---|
| Botões | `Button` com variante `primary` para a ação principal da área, `secondary` para ações auxiliares e `quiet` para controlos com baixo relevo. Usar link para navegação externa ou downloads com endereço próprio. |
| Métricas | `Metric` dentro de uma lista de definições. Rótulo, valor, unidade e evidência em ordem visual e semântica. Ausência de dados usa traço com contexto próximo. Zero significa uma observação de valor zero. |
| Área de trabalho | `Surface` com título próprio, espaçamento coerente e um objetivo. Em desktop, preservar a relação entre seleção e detalhe. Em largura estreita, mostrar destino e ação de regresso claros. |
| Tabelas | Cabeçalhos com `scope`, métricas alinhadas ao fim da célula, período e unidades nos cabeçalhos. Quando necessário, permitir deslocação no contentor local identificado e focável. |
| Gráficos | Reutilizar Recharts, legendas, sincronização e amostragem. Rotular os eixos nas mesmas unidades da leitura. Usar traço, forma ou texto além de cor. Dar ao toque e ao teclado uma forma de consultar os valores. Oferecer tabela ou resumo quando isso facilitar a leitura. |
| Tooltips | Informação pontual de apoio com forma de acesso por foco e toque. Colocar instruções indispensáveis no ecrã, junto ao controlo. Para séries sincronizadas, usar o mesmo instante em gráfico, mapa e telemetria. |
| Filtros e campos | Filtro junto da lista ou do gráfico afetado. Etiqueta explícita. Associar ajuda e erro por `aria-describedby` e usar `aria-invalid` apenas se houver erro. Manter a seleção durante navegação compatível. |
| Menus e submenus | Navegação usa grupos expansíveis, estado atual por texto e `aria-current`, e nomes consistentes com pesquisa e tutorial. Um botão de grupo apenas expande o grupo. |
| Separadores | `Tabs` para painéis locais de ativação imediata. Setas, Home e End navegam dentro do conjunto. Para um conjunto pesado que precise de carga ao abrir, usar acionamento explícito ou uma página. |
| Disclosure | Usar `Disclosure` ou `DisclosureHeading` com título, subtítulo opcional e chevron. As ações auxiliares ficam fora do acionador. Painéis centrais como o Laboratório ficam visíveis ao selecionar o separador. |
| Diálogos e folhas | `Modal` usa o diálogo nativo. A variante `sheet` abre junto da base em ecrãs estreitos. Usar `closeOnBackdrop` quando for seguro. Confirmar que o gesto começa e termina fora. Escape fecha e o foco regressa ao invocador. |
| Carregamento de gráficos | Reservar a altura do gráfico. Mostrar em preparação, sem dados ou falha junto ao registo selecionado. Usar as transições apenas quando existirem dados e respeitar `prefers-reduced-motion`. |
| Estados | `StatusNotice` diferencia informação, sucesso, atenção e erro. Mensagens de erro indicam como recuperar. Operações em curso anunciam a mudança de estado e mostram progresso determinado quando existe uma medida fiável. |

## Validação

Testar tema claro e escuro, português e inglês e unidades métricas e imperiais. Como referência de comparação usar 360, 390, 768, 1024, 1440 e 1920 px, mais orientação horizontal. Inspecionar foco, correntes de leitura, contraste, ampliação e ausência de deslocação horizontal no documento. Registar o que foi medido e o que foi observado antes de concluir uma migração. [Arquitetura e critérios](UX_ARCHITECTURE.md)
