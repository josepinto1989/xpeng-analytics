# Plano de implementação após aprovação visual

## Condições de entrada

O utilizador escolhe uma direção ou combinação a partir dos três protótipos. A primeira intervenção entrega auditoria, referências, inventário, matriz e protótipos independentes. A aprovação visual permite iniciar a implementação incremental na branch de design. A publicação em produção continua a depender de autorização específica.

Fixar o commit de referência, guardar a versão visual da mesma e usar as mesmas amostras sintéticas nos dois modos. Distinguir as alterações locais preexistentes do estado publicado em staging. A matriz de preservação acompanha cada alteração. Um protótipo aprovado valida uma direção de experiência. A paridade dos resultados e dos dados é validada na implementação.

## Sequência proposta

| Etapa | Alteração | Critério de passagem |
|---|---|---|
| 1 · Fundamentos | Formalizar tipografia, cor, superfícies, espaçamento, unidades, layout, motion e padrões acessíveis. Criar uma galeria local, `docs/DESIGN_SYSTEM.md` e `docs/UX_ARCHITECTURE.md`. Acrescentar regras ao `AGENTS.md` preservando as instruções existentes | Componentes reproduzem a direção escolhida em PT e EN, light e dark, com estado normal, foco, seleção, erro e vazio |
| 2 · Estrutura comum | Isolar navegação, cabeçalho, período, pesquisa, definições e importação do corpo dos ecrãs. Estabelecer IDs estáveis para páginas, secções e alvos de tutorial | Navegação por teclado, pesquisa e mudança de modo abrem o destino esperado. Seleções e período mantêm-se nos destinos compatíveis |
| 3 · Simples | Migrar Visão geral, Viagens, Carregamentos, Bateria e O meu carro de forma incremental | Os percursos essenciais funcionam em 360, 390 e 768 px. O salto para Avançado mantém o registo. Sem observações suficientes, o ecrã comunica a limitação |
| 4 · Avançado | Migrar Condução e Energia por espaços. Depois migrar Visão geral, Insights, Comparações, Ferramentas e O meu XPENG | Todas as linhas da matriz relativas aos espaços migrados têm destino e teste. Listas longas, mapa, Replay e cálculos demorados conservam a estratégia de carregamento diferido |
| 5 · Dados e relatórios | Aplicar o sistema visual aos percursos de importação, armazenamento, exportação, qualidade e relatórios. Manter os contratos do worker, do Drive, do IndexedDB e do ficheiro `.xpeng` | Importe incremental, deduplicação, exportação, restauro e formatos antigos passam os testes. Tarefas de utilizador, avisos e confirmação continuam acessíveis |
| 6 · Validação transversal | Rever matemática, performance, acessibilidade, traduções, privacidade e comportamento responsivo. Acrescentar `docs/design/VISUAL_VALIDATION.md` com evidência, resultados e limitações | Valores preservados com os mesmos dados e filtros. Nenhum destino crítico inacessível. Promover apenas o candidato validado para staging |
| 7 · Validação do proprietário | Disponibilizar o candidato em staging com uma lista curta de percursos e históricos sintéticos | Aprovação da experiência e resolução das regressões aceites. A publicação oficial constitui uma decisão posterior |

Cada etapa deve caber numa alteração reversível e verificável. Modularizar o dashboard seguindo os limites reais dos ecrãs. Extrair componentes e estilos partilhados quando existir reutilização verificável. Cálculos, mapeamento de unidades, exportação, armazenamento e processamento do histórico continuam nas camadas atuais. Partilhar estado e contratos entre os modos.

## Verificação contínua

| Área | Abrangência e evidência |
|---|---|
| Funcional | Amostra curta com GPX, AC e DC, temperaturas, configurações e custos. Segunda amostra sem GPX, comparações ou séries suficientes. Históricos segmentados extensos e versões `.xpeng` anteriores. Executar importação, pesquisa, alternância de modo, simuladores, edição, filtros, exportações locais, Replay e relatórios |
| Igualdade de valores | Jogos de dados e entradas idênticos na baseline e no candidato. Comparar números antes da formatação, os valores apresentados após conversão e as unidades no ecrã. Exercitar período parcial, mistura de moedas, registos agrupados, divisões sem denominador e ausência de telemetria |
| Visual | Capturas nos dois temas a 360, 390, 768, 1024, 1440 e 1920 px, mais orientação horizontal no telemóvel. Verificar listas de seleção, estados vazios, textos longos nas duas línguas, números largos, mapas e gráficos. Acertar as diferenças deliberadas em revisão visual |
| Acessibilidade | Testar reflow, texto a 200%, contraste, navegação e seleções por teclado, retorno de foco, anúncios de atualização e erro, semântica de tabelas e preferência de animação reduzida. Separar teste automatizado de avaliação manual com leitor de ecrã. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) |
| Desempenho | Recolher tempos de primeiro ecrã útil, alternância de modo, importação, seleção de viagem e expansão de gráfico. Medir a memória após abrir um histórico extenso e visitar os módulos pesados. Usar a mesma máquina, amostra, browser e viewport para comparar medianas. Rever regressões antes de mudar limites de carregamento ou de cache |
| Privacidade | Intercetar pedidos nos testes. Aceitar apenas comunicações existentes e autorizadas nos percursos que as ativam. Verificar OAuth, mapa, persistência local e exportações de ficheiro. Utilizar fixtures sintéticas em screenshots, logs e artefactos |
| Automação | Executar testes Python, suite web, `test:phase-a`, build e public-tree audit. Verificar no manifesto quais os testes já cobertos pela suite principal. Acrescentar testes de regressão onde uma mudança de navegação, estado ou componentes não tem cobertura |

## Riscos e resposta

- **Perder a seleção ao navegar.** Guardar identificadores e período no estado partilhado. Testar listas filtradas, mudança de modo e regresso ao ecrã anterior.
- **Esconder uma ferramenta importante.** Ligar a análise aos dados que a originam. Manter acesso pelo índice do modo Avançado, pesquisa e atalhos existentes. Verificar cada destino na matriz.
- **Mudar interpretações por apresentação.** Manter as distinções entre medição, estimativa, interpolação e referência. Associar cobertura e período aos valores afetados. Dar prioridade ao valor conhecido e manter a razão para um valor indisponível.
- **Aumentar RAM com mais espaços simultâneos.** Montar gráficos e mapas pesados quando visíveis ou necessários. Preservar a vista selecionada e as entradas do formulário mesmo quando o gráfico é desmontado.
- **Estilos inconsistentes entre app, preferências e overlays.** Definir tokens comuns no âmbito de cada tema. Verificar modais, menus, tooltips e painéis portados renderizados fora do contentor principal.
- **Alterações no armazenamento ou dados pessoais.** Evitar migração do formato como parte do redesign. Rever exportação, IndexedDB, backup e RAW com amostras sintéticas e credenciais de teste autorizadas para validações ao vivo.
- **Prometer compatibilidade sem verificação.** Exercitar formatos exportados e avisos de cobertura na app. Distinguir verificações contra documentação de pedidos reais a Google Drive, HERE, TomTom ou serviços públicos.

## Ponto de recuperação

Registar a escolha, commit de referência, versões testadas, amostras, resultados e itens pendentes em `docs/design/PROGRESS.md`. Manter checkpoints separados por módulo até ao candidato de staging. Em caso de regressão, retirar a alteração do módulo no ramo de design e recuperar a seleção anterior. A direção escolhida pode evoluir após feedback de uso sem alterar os contratos existentes.
