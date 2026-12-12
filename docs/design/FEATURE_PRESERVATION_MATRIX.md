# Matriz de preservação funcional · XPENG Analytics 3.0

Baseline 9c73eab. [Inventário](FUNCTIONAL_INVENTORY.md) contém o detalhe de métricas e estados por área. Cada linha é um contrato de preservação. **P** indica ação prevista apenas após aprovação do conceito. **P · demo** indica que as propostas visuais devem demonstrar o percurso central desse grupo. Nenhuma linha assinala uma migração efetiva. S = Simples. A = Avançado. L1 = essencial. L2 = contexto. L3 = técnico.

| Identificador | Funcionalidade | Localização atual | Modo atual | Localização proposta | Nível de acesso | Teste de validação | Estado de implementação |
|---|---|---|---|---|---|---|---|
| NAV-01 | Navegação primária e responsiva | Sidebar, topo e seletor mobile | S/A | Estrutura comum, navegação adaptada ao modo | L1 | Todos os destinos em 360–1920 px, rotação mobile, seleção e regresso à lista | P · demo |
| NAV-02 | Estado de modo, período e registo | Dashboard | S/A | Cabeçalho e atalhos contextuais | L1 | Alternar S/A com período personalizado, seleção, pesquisa e filtro; regressar a uma secção só de A | P · demo |
| NAV-03 | Definições e guia | Entrada, barra de ferramentas, O meu carro | S/A | Definições globais | L1 | Tema, locale, unidades, pressão, abrir e fechar por teclado, recarregar e reabrir guia | P · demo |
| NAV-04 | Pesquisa e atalhos | Global Search | S/A | Pesquisa global | L1 | Procurar data, viagem, grupo, carga, gráfico, secção e definições por EN/PT e com/sem acentos | P |
| NAV-05 | Cobertura, estado de armazenamento e versão | Cabeçalho/rodapé e O meu carro | S/A | Estado dos dados e Dados | L1 | Ver mesmas datas e distinguir armazenamento temporário, local, Drive e beta | P · demo |
| OVR-01 | Indicadores e tendência do período | Visão geral / Driver Cockpit | S/A | Visão geral | L1 | Valores iguais aos da baseline no mesmo período, filtros e unidade, incluindo nulos e comparação anterior | P · demo |
| OVR-02 | Pulso, observações e eventos | Driver Cockpit / Visão geral | S/A | Visão geral e Insights | L1/2 | Eventos abrem a viagem ou carga correta; SOC/pneus/estacionamento conservam origem e data | P · demo |
| OVR-03 | Balanço e métricas secundárias | Detalhe Driver Cockpit | A | Visão geral → Detalhe do período | L2 | Expandir gráfico de energia e verificar condução, energia e eficiência | P |
| OVR-04 | Observações, confiança e cartões | Insights / Bateria | A | Visão geral → Insights; Energia → Bateria | L2/3 | Dispensar/restaurar, abrir origem, gerar PNG local sem coordenadas nem identificadores | P |
| OVR-05 | Resumo mensal e comparação sazonal | Insights | A | Visão geral → Insights | L2 | Navegar entre períodos e comparar amostras e séries mensais | P |
| OVR-06 | Comparação temporal independente | Comparações | A | Visão geral → Comparações | L2 | Mesmas janelas, séries e diferenças; referência zero/indisponível mantém estado | P |
| OVR-07 | Destaques e cartão local | Destaques | A / ligação S | Visão geral → Destaques | L2 | Abrir, sair, exportar PNG; comparar máximos e disponibilidade de 0–100 km/h | P |
| DRV-01 | Lista, filtros e detalhe | Viagens | S/A | Condução → Viagens | L1/2 | Selecionar, filtrar e procurar viagem, incluindo sem GPS e agrupada | P · demo |
| DRV-02 | Classificação, notas e sugestões | Detalhe de Viagem | A | Condução → Viagens → Dados do registo | L2 | Editar origem/destino/rótulo/finalidade e notas, reabrir e validar persistência | P |
| DRV-03 | Grupos, segmentos e paragens | Viagens | A | Condução → Viagens → Grupos | L2/3 | Criar/rever/remover grupo, ver cargas intermédias e confirmar que os originais ficam | P |
| DRV-04 | Mapa, métricas e elevação | Viagens e Replay | S/A | Condução → Viagens → Percurso, Replay | L2/3 | Seguimento por hora comum, alternar métrica e elevação, cobertura parcial e sem GPS | P · demo |
| DRV-05 | Telemetria da viagem | Viagens → Energia/Condução/Bateria/Técnico | A | Condução → Viagens → Telemetria | L3 | Velocidade, potência, SOC, temperatura, pedais, G, direção, motores e pneus por instante; sinal ausente continua assinalado | P · demo |
| DRV-06 | CSV de viagens filtradas | Viagens, ação de lista | A | Condução → Viagens → Exportar | L3 | Conteúdo e contagem correspondem à seleção, incluindo unidades, metadados e grupos | P |
| DRV-07 | Dinâmica e perfil estimado | Condução | A | Condução → Dinâmica | L2/3 | Forças, velocidades, distribuição, eventos e perfil iguais ao snapshot | P |
| DRV-08 | Atividade e distribuições temporais | Atividade | A | Condução → Atividade | L2 | Comparar dia/hora local, gráfico diário, distância e viagens mensais com baseline | P |
| DRV-09 | Curva pessoal de consumo e parâmetros | Condução | A | Condução → Curva de consumo | L2/3 | Aplicar temperatura/gradiente/estabilidade; verificar compatibilidade antiga, confiança, formatos e disponibilidade ABRP/HERE/TomTom | P |
| DRV-10 | Benchmark de consumo | Condução → Curva de consumo | A | Condução → Curva de consumo → Referência | L3 | Importar JSON válido, obter zero com a mesma curva, sinalizar ficheiro de carga e referência incompleta | P |
| DRV-11 | Calendário, replay e telemetria visual | Replay | A / ligação S | Condução → Replay | L2/3 | Seleção, play/pause, velocidade, seek, eventos, cursor no mapa e alternativa sem GPS | P |
| CHG-01 | Sessões e filtro AC/DC/categoria | Carregamentos | S/A | Energia → Carregamentos | L1/2 | Filtros combinados, detalhe acompanha seleção; valores SOC/potência/tempo/custo consistentes | P · demo |
| CHG-02 | Totais, hábitos, tipos e eficiência | Carregamentos | A | Energia → Carregamentos → Análise do período | L2 | Somar contagens e energia/rede, comparar AC/DC, perdas, tendências e limites recorrentes | P |
| CHG-03 | Telemetria da sessão | Carregamentos | A | Energia → Carregamentos → Detalhe técnico | L3 | Testar SOC/potência/tensão/corrente/temperatura e séries em falta; cursor alinhado | P · demo |
| CHG-04 | Classificar e estimar custo por carga | Carregamentos | A | Energia → Carregamentos → Custos da sessão | L2 | Carga gratuita, tarifa, custo manual e categoria; relatório e CSV usam o resultado correto | P |
| CHG-05 | CSV de cargas filtradas | Carregamentos | A | Energia → Carregamentos → Exportar | L3 | Conteúdo e contagem correspondem a data, AC/DC e categoria selecionados | P |
| CHG-06 | Comparação de duas cargas | Charging Lab | A | Energia → Charging Lab → Comparar | L2 | Combinar sessões do mesmo tipo, recalcular tempos e testar uma amostra insuficiente | P · demo |
| CHG-07 | Curva pessoal AC/DC e exportações | Carregamentos → Curva pessoal | A | Energia → Charging Lab → Curva | L2/3 | Filtros, amostra, banda observada/interpolada, exportar CSV/JSON/SVG/PNG | P · demo |
| CHG-08 | Calculadora e janela baixa SOC | Carregamentos → Curva pessoal | A | Energia → Charging Lab → Simulador | L2/3 | Alternar curva/manual, comparar 4,5 e 11 kW, validar limites; 0–10% observado quando existem leituras completas | P · demo |
| CHG-09 | CSV/JSON de simulação e APIs | Calculadora | A | Energia → Charging Lab → Exportar cenário | L3 | Tipos AC/DC, bandas e limites; fragmentos DC de fornecedor só com cobertura exigida | P |
| CHG-10 | Estratégias e velocidade de recuperação | Carregamentos | A | Energia → Charging Lab → Estratégias | L2 | Segregar AC/DC, testar amostra única sem índice e mediana de referência | P |
| BAT-01 | Autonomia, capacidade, confiança e histórico | Bateria | S/A | Energia → Bateria | L1/2 | Comparar capacidade/SOH, observação e referência; null separado de zero; atualizar ao alterar período | P · demo |
| BAT-02 | Modelo/versão de veículo | O meu carro / Bateria | S/A | O meu carro / Energia → Bateria | L2 | Salvar variante e referência personalizada, descarregar/reabrir .xpeng | P |
| BAT-03 | Exposição observada e ciclos | Bateria → Utilização | A | Energia → Bateria → Utilização | L2/3 | Ciclos = energia/capacidade; exposições nunca superiores à cobertura; recuperar dados históricos por mês | P · demo |
| BAT-04 | Temperatura, SOC, eficiência e capacidade técnica | Bateria | A | Energia → Bateria → Medições | L3 | Mesma série, unidade, cobertura e estados vazios para cada campo | P · demo |
| BAT-05 | Investigação de perdas em estacionamento | Bateria | S/A | Energia → Bateria → Estacionamento | L2/3 | Observação por paragem, energia, tempo, confiança e perda no período | P |
| BAT-06 | Simulador de autonomia | Bateria | A | Energia → Simuladores / Bateria | L2 | Caso 80→10%, capacidade alterada, consumo médio/velocidade e falta de dados | P |
| BAT-07 | Relatório PDF de bateria | Bateria Simples | S | Energia → Bateria / relatório contextual S | L3 | PDF local bilingue com referência, data, capacidade e limitações da estimativa | P |
| OWN-01 | Pressão e observações | Pneus | A | O meu XPENG → Pneus | L2/3 | Alternar bar/psi, comparação entre eixos e sinais parciais | P |
| OWN-02 | Tendências mensais e contexto de condução | Tendências | A | Energia → Tendências e ligação de Condução | L2 | Comparar séries mensais e distribuição estimada por padrão | P |
| OWN-03 | Versões e impacto XOS | Tendências | A | O meu XPENG → Impacto XOS | L2/3 | Registar, comparar 7/14/30, confirmar exclusão da data da atualização e restauro | P |
| OWN-04 | Tarifas e categorias | O meu carro / O meu XPENG | S/A | O meu XPENG → Custos | L2 | Criar tarifas fixas e horárias, mudar ativa e conferir custos com fusos/moedas | P |
| OWN-05 | Lembretes por data/odómetro | O meu carro / O meu XPENG | S/A | O meu XPENG → Manutenção | L2 | Criar, marcar e remover vários tipos; estado coerente e guardado | P |
| OWN-06 | Configurações e custo de utilização | O meu XPENG | A | O meu XPENG → Configurações e Custos | L2/3 | Condições datadas, moedas, despesas, cobertura, não somar compra e depreciação, restauro .xpeng | P |
| ANA-01 | Estúdio de gráficos pessoais | Os meus gráficos | A | Ferramentas → Os meus gráficos | L3 | Criar todos os tipos, conservar séries, ordem, preview, exportação/restauro e pesquisa | P |
| ANA-02 | Relatório de utilização e CSV | Relatórios | A / ligação S | Ferramentas → Relatórios | L3 | Gerar PDF com/sem mapa, custos, destaques e gráficos; verificar filtros e ficheiro CSV | P |
| DAT-01 | Entrada e importação incremental | Entrada, Dados, O meu carro | S/A | Entrada e Ferramentas → Dados | L1/2 | ZIP único, vários ZIP, duplicados, ZIP+.xpeng, erro, cancelar, seleção por teclado | P |
| DAT-02 | GPX/CSV/ZIP GPS e retenção | Dados | S/A | Ferramentas → Dados → Percursos | L2/3 | Importar, aparar, deduplicar, atualizar correspondência e preservar percursos recentes | P |
| DAT-03 | Exportação e restauro .xpeng | Dados, O meu carro, Entrada | S/A | Ferramentas → Dados → Histórico | L1/2 | v8 segmentado com datas, metadados e longo histórico; formatos antigos suportados | P |
| DAT-04 | IndexedDB e lembrete de importação | Dados e O meu carro | S/A | Ferramentas → Dados → Neste dispositivo | L2 | Opt-in, reabrir, remover só a cópia, restauro desativado por omissão, cadência 7–30 dias | P |
| DAT-05 | Drive, back up e restauro | Entrada e Dados | S/A | Ferramentas → Dados → Google Drive | L2 | Mocks, conta dedicada de teste posteriormente, desconexão, expiração, atualização, permissões e preservação do último backup | P |
| DAT-06 | RAW e GPX originais em Drive | Dados | S/A | Ferramentas → Dados → Originais | L3 | Opções independentes, seleção por cobertura, deduplicação, download e envio ao lixo | P |
| DAT-07 | Qualidade, lacunas e cobertura | Qualidade / Dados | A | Ferramentas → Dados e qualidade | L2/3 | Ver cobertura por família e dia, odómetro, sinais e alertas; dispensar/restaurar sem alterar telemetria | P |
| DAT-08 | Centro de proteção e exportação consolidada | Dados Avançado | A | Ferramentas → Dados → Proteção / Exportações | L3 | Frescura e cobertura coerentes; três CSV e manifesto, SHA-256, progresso/memória e erro | P |
| SYS-01 | Estado vazio, progresso e erro | Todas as superfícies | S/A | Junto da ação ou métrica afetada | L1–3 | Espera/zero/indisponível distintos; testar diversos focos, cancelamento e mensagem com solução | P · demo |
| SYS-02 | Privacidade e comunicação externa | Entrada, análise, Drive e mapas | S/A | Fronteiras existentes | L1–3 | Sem pedidos novos e sem transmissão de telemetria; mapa e Drive só nas ações já existentes | P |

Cada ensaio de uma migração aprovada deve indicar versão, fixture, ação, resultado observado e evidência. As linhas com métricas exigem equivalência numérica para os mesmos dados e valores de filtros. As linhas com estado persistente exigem a sequência guardar → fechar/reabrir → confirmar, além de verificação de erro. Os protótipos usam dados fictícios e demonstram padrões de utilização.
