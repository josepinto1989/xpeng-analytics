# Matriz de preservação funcional · XPENG Analytics 3.0

## 3.0.1 · ZIP do Drive

Nos dois modos, a área de cópias do Drive permite otimizar os ZIP. A comparação requer consentimento e o envio para o lixo exige confirmação separada. O reprocessamento aceita conjuntos reduzidos após validação.

## 3.0.0 · Apoio voluntário

O link Ko-fi mantém-se na entrada e nos rodapés. Nos dois modos, também está na barra lateral ou nas Definições em ecrãs compactos. Só abre por ação do utilizador.

## 3.0.0-rc.4 · DAT-05 e DAT-06

Mantêm-se os acessos. Escritas Drive exigem destino privado verificável. Leitura e exportação local continuam disponíveis. [Ensaios e limites](../audit/RC4_READINESS.md). O staging independente bloqueia mosaicos externos.

## 3.0.0-rc.3 · Validação incremental

Mantêm-se os 58 identificadores e os acessos documentados. O [registo por contrato](../audit/evidence/rc3-results.json) separa evidência anterior de regressões dirigidas. Não se repetiram 58 percursos manuais. As restrições de proteção seguintes prevalecem sobre as linhas históricas.

| Contratos | Alteração ou confirmação | Validação |
|---|---|---|
| NAV-01–05, SYS-01–02 | Preferências por ambiente, banner e aviso de conflito com possibilidade de exportação | Perfis, separadores, traduções e testes de modo Simples |
| DAT-01–04, DAT-07–08 | Confirmação de veículo, validação CRC, v8, leitura antiga e recuperação local | Incrementos, GPX, CSV, compatibilidade v1–8 e falhas injetadas |
| DAT-05–06 | Drive disponível no canal de produção. Desativado deliberadamente em staging. Cada autorização aplica-se à sessão e ao histórico. Com o arquivo ativo, cada importação ZIP reavalia a cobertura das datas como na 2.8. A ação manual compara os CSV | Contas A/B e backups simulados. Validação real pendente |
| DRV-01–11, CHG-01–10, BAT-01–07 | Detalhe entre blocos, cobertura energética, preço e planeador com confiança | Motor, calendário, curva, comparação e relatórios |
| OWN-01–06, ANA-01–02, OVR-01–07 | Totalização em segundos e dias locais, XOS, metadados e gráficos recuperáveis | 12 indicadores, recuperação com grupo e gráfico, 66 controlos matemáticos e suites existentes |

## 3.0.0-rc.2 · Alterações face à RC1

A candidata destina-se apenas a staging. Esta tabela complementa os contratos anteriores. A [validação da RC2](RC2_VALIDATION.md) distingue os ensaios realizados das limitações. As [notas da candidata](../RELEASE_NOTES_3.0.md) incluem fórmulas, exemplos sintéticos e medições.

| Contratos | Alteração observável | O que se mantém |
|---|---|---|
| NAV-02/03 · OVR-01 a 06 · CHG-02/04 | A seta segue o valor apresentado. A avaliação é independente do sentido. Uma igualdade, uma diferença inferior a 0,1% e uma comparação indisponível têm indicações distintas. | Modos, períodos, idiomas e seleção de unidades. Uma distância maior não recebe juízo de valor. Só se comparam custos com cobertura completa e moeda compatível. |
| OVR-01 a 06 · DRV-10 | Em mi/kWh, as percentagens usam a eficiência de cada período antes de arredondar. A seleção mensal pode mudar com a unidade. | Dados de origem, limiar mensal de 10%, eventos de anomalia e identificadores das observações dispensadas. |
| BAT-01/04 · OWN-02/06 | A autonomia, os eixos de temperatura e os rótulos de eficiência dos gráficos afetados seguem o sistema escolhido. | Referências do veículo, configurações, observações de origem e âmbito temporal. |
| ANA-01/02 · DAT-07 | Os resumos emparelham energia e distância por dia. As lacunas mantêm-se nos gráficos e no PDF. As escalas do PDF respeitam o sentido dos valores e a unidade escolhida. | Distância total, zeros medidos quando válidos, definições dos gráficos, opções do relatório e estrutura das exportações de dados. |
| DAT-01 · DRV-09 | O seletor de ficheiro deixa espaço para todas as bandas da curva em ecrãs estreitos. A informação de cada banda cabe no gráfico. | Importação, filtros, parâmetros, segmentos e exportações CSV, JSON, SVG e PNG. |
| NAV-02/03 · OVR-01/02 · OWN-01 · SYS-01 | Aumenta o contraste no tema claro em rótulos, texto de apoio, variações desfavoráveis, comparações indisponíveis e valores de pressão. | Tema escuro, organização, significado dos estados e unidades de pressão. |
| DAT-03 a 06 · SYS-02 | Sem alteração de formatos ou de persistência. | Históricos `.xpeng`, processamento local e Drive pessoal opcional. A validação sintética não abrange uma conta Drive real. |

As 11 melhorias P2 e a preferência P3 continuam no [backlog de 3.1](BACKLOG_3.1.md). A coluna de validação da tabela histórica abaixo refere-se à beta.23.

## Contratos de referência · beta.23

Baseline `9c73eab`. [Inventário](FUNCTIONAL_INVENTORY.md) contém o detalhe de métricas e estados por área. Cada linha é um contrato de preservação. S = Simples. A = Avançado. L1 = essencial. L2 = contexto. L3 = técnico. A coluna de validação distingue o browser, as suites e a cobertura restante. [Resultados e checklist](CANDIDATE_VALIDATION.md).

| Identificador | Funcionalidade | Localização atual | Modo atual | Localização proposta | Nível de acesso | Teste de validação | Estado de implementação | Validação beta.23 |
|---|---|---|---|---|---|---|---|---|
| NAV-01 | Navegação primária e responsiva | Sidebar, topo e seletor mobile | S/A | Estrutura comum, navegação adaptada ao modo | L1 | Todos os destinos em 360–1920 px, rotação mobile, seleção e regresso à lista | Migrado | Browser. Grupos, destinos, alternância e larguras emuladas. |
| NAV-02 | Estado de modo, período e registo | Dashboard | S/A | Cabeçalho e atalhos contextuais | L1 | Alternar S/A com período personalizado, seleção, pesquisa e filtro; regressar a uma secção só de A | Migrado | Browser. Período, pesquisa da lista e seleção mantidos na alternância. |
| NAV-03 | Definições e guia | Entrada, barra de ferramentas, O meu carro | S/A | Definições globais | L1 | Tema, locale, unidades, pressão, abrir e fechar por teclado, recarregar e reabrir guia | Migrado | Browser. Escape e clique exterior preservam preferências e rascunho do veículo. Editor centralizado em Definições. |
| NAV-04 | Pesquisa e atalhos | Global Search | S/A | Pesquisa global | L1 | Procurar data, viagem, grupo, carga, gráfico, secção e definições por EN/PT e com/sem acentos | Migrado | Browser. Diálogo, Tab, setas, seleção, Escape, retorno do foco, abertura das Definições e de grupo por nome. Suite de indexação e acentos. |
| NAV-05 | Cobertura, estado de armazenamento e versão | Cabeçalho/rodapé e O meu carro | S/A | Estado dos dados e Dados | L1 | Ver mesmas datas e distinguir armazenamento temporário, local, Drive e beta | Migrado | Browser. Cobertura, histórico, armazenamento local. Drive com mocks. |
| OVR-01 | Indicadores e tendência do período | Visão geral / Driver Cockpit | S/A | Visão geral | L1 | Valores iguais aos da baseline no mesmo período, filtros e unidade, incluindo nulos e comparação anterior | Migrado | Paridade dos indicadores. Gráfico Simples com datas, observações, período completo, pontos isolados visíveis e agrupamento para janelas longas. |
| OVR-02 | Pulso, observações e eventos | Driver Cockpit / Visão geral | S/A | Visão geral e Insights | L1/2 | Eventos abrem a viagem ou carga correta; SOC/pneus/estacionamento conservam origem e data | Migrado | Browser. Leituras com data e acessos. Teste de regressão da leitura mais recente por campo. |
| OVR-03 | Balanço e métricas secundárias | Detalhe Driver Cockpit | A | Visão geral → Detalhe do período | L2 | Expandir gráfico de energia e verificar condução, energia e eficiência | Acesso preservado | Build, paridade de energia e resumo. Revisão manual do balanço. |
| OVR-04 | Observações, confiança e cartões | Insights / Bateria | A | Visão geral → Insights; Energia → Bateria | L2/3 | Dispensar/restaurar, abrir origem, gerar PNG local sem coordenadas nem identificadores | Acesso por Análises do período | Suite de observações, dispensas e cartões. Falta repetir exportação pelo novo menu. |
| OVR-05 | Resumo mensal e comparação sazonal | Insights | A | Visão geral → Insights | L2 | Navegar entre períodos e comparar amostras e séries mensais | Acesso por Análises do período | Suite do resumo mensal e comparação sazonal. |
| OVR-06 | Comparação temporal independente | Comparações | A | Visão geral → Comparações | L2 | Mesmas janelas, séries e diferenças; referência zero/indisponível mantém estado | Acesso por Análises do período | Paridade dos intervalos e resultados. |
| OVR-07 | Destaques e cartão local | Destaques | A / ligação S | Visão geral → Destaques | L2 | Abrir, sair, exportar PNG; comparar máximos e disponibilidade de 0–100 km/h | Acesso por Análises do período | Browser. Diálogo mantém contexto e permite exportar PNG. Suite de máximos e exportação. |
| DRV-01 | Lista, filtros e detalhe | Viagens | S/A | Condução → Viagens | L1/2 | Selecionar, filtrar e procurar viagem, incluindo sem GPS e agrupada | Migrado | Browser. Lista, pesquisa e seleção. Agrupamento na suite. |
| DRV-02 | Classificação, notas e sugestões | Detalhe de Viagem | A | Condução → Viagens → Dados do registo | L2 | Editar origem/destino/rótulo/finalidade e notas, reabrir e validar persistência | Acesso preservado | Browser. Gravar nota e confirmar após exportação e restauro. Suite de metadados. |
| DRV-03 | Grupos, segmentos e paragens | Viagens | A | Condução → Viagens → Grupos | L2/3 | Criar/rever/remover grupo, ver cargas intermédias e confirmar que os originais ficam | Acesso preservado | Browser. Criar, abrir segmento, renomear, reimportar, pesquisar e desagrupar sem perder originais. Suite de grupos e paridade. |
| DRV-04 | Mapa, métricas e elevação | Viagens e Replay | S/A | Condução → Viagens → Percurso, Replay | L2/3 | Seguimento por hora comum, alternar métrica e elevação, cobertura parcial e sem GPS | Acesso preservado | Browser. Importação GPX e movimento do marcador e da referência de elevação ao passar no gráfico. Suite de sincronização e Replay. |
| DRV-05 | Telemetria da viagem | Viagens → Energia/Condução/Bateria/Técnico | A | Condução → Viagens → Telemetria | L3 | Velocidade, potência, SOC, temperatura, pedais, G, direção, motores e pneus por instante; sinal ausente continua assinalado | Acesso preservado | Browser. Abertura da viagem e curvas. Paridade do detalhe diferido. |
| DRV-06 | CSV de viagens filtradas | Viagens, ação de lista | A | Condução → Viagens → Exportar | L3 | Conteúdo e contagem correspondem à seleção, incluindo unidades, metadados e grupos | Acesso preservado | Suite e paridade de CSV. |
| DRV-07 | Dinâmica e perfil estimado | Condução | A | Condução → Dinâmica | L2/3 | Forças, velocidades, distribuição, eventos e perfil iguais ao snapshot | Migrado | Suite de bandas e perfil. Revisão manual do detalhe. |
| DRV-08 | Atividade e distribuições temporais | Atividade | A | Condução → Atividade | L2 | Comparar dia/hora local, gráfico diário, distância e viagens mensais com baseline | Tema comum | Acesso pelo grupo Condução. Falta inspeção de todas as séries. |
| DRV-09 | Curva pessoal de consumo e parâmetros | Condução | A | Condução → Curva de consumo | L2/3 | Aplicar temperatura/gradiente/estabilidade; verificar compatibilidade antiga, confiança, formatos e disponibilidade ABRP/HERE/TomTom | Migrado | Browser. Curva, filtros, estatísticas e exportação CSV/JSON/SVG/PNG. |
| DRV-10 | Benchmark de consumo | Condução → Curva de consumo | A | Condução → Curva de consumo → Referência | L3 | Importar JSON válido, obter zero com a mesma curva, sinalizar ficheiro de carga e referência incompleta | Migrado | Browser. Importação de referência e comparação consigo própria. |
| DRV-11 | Calendário, replay e telemetria visual | Replay | A / ligação S | Condução → Replay | L2/3 | Seleção, play/pause, velocidade, seek, eventos, cursor no mapa e alternativa sem GPS | Tema comum | Browser. Iniciar, pausar, 10×, avançar com o teclado e regressar à lista. Eventos e sincronização na suite. |
| CHG-01 | Sessões e filtro AC/DC/categoria | Carregamentos | S/A | Energia → Carregamentos | L1/2 | Filtros combinados, detalhe acompanha seleção; valores SOC/potência/tempo/custo consistentes | Migrado | Browser. Tipo e localização combinados, resultado vazio e reposição dos filtros sem mudar de período. |
| CHG-02 | Totais, hábitos, tipos e eficiência | Carregamentos | A | Energia → Carregamentos → Análise do período | L2 | Somar contagens e energia/rede, comparar AC/DC, perdas, tendências e limites recorrentes | Migrado | Browser. Acesso à análise por teclado. Paridade de energia e eficiência. |
| CHG-03 | Telemetria da sessão | Carregamentos | A | Energia → Carregamentos → Detalhe técnico | L3 | Testar SOC/potência/tensão/corrente/temperatura e séries em falta; cursor alinhado | Migrado | Browser. Espaço reservado, estados de espera e falha, incluindo interrupção do Worker, e ausência de telemetria antiga ao mudar de sessão. Paridade dos detalhes. |
| CHG-04 | Classificar e estimar custo por carga | Carregamentos | A | Energia → Carregamentos → Custos da sessão | L2 | Carga gratuita, tarifa, custo manual e categoria; relatório e CSV usam o resultado correto | Migrado | Browser. Abertura de custos da sessão. Edição e tarifas cobertas na suite. |
| CHG-05 | CSV de cargas filtradas | Carregamentos | A | Energia → Carregamentos → Exportar | L3 | Conteúdo e contagem correspondem a data, AC/DC e categoria selecionados | Acesso preservado | Paridade e suite de CSV. |
| CHG-06 | Comparação de duas cargas | Charging Lab | A | Energia → Charging Lab → Comparar | L2 | Combinar sessões do mesmo tipo, recalcular tempos e testar uma amostra insuficiente | Migrado | Browser. Ferramentas centrais visíveis ao abrir o Laboratório. Paridade dos resultados. |
| CHG-07 | Curva pessoal AC/DC e exportações | Carregamentos → Curva pessoal | A | Energia → Charging Lab → Curva | L2/3 | Filtros, amostra, banda observada/interpolada, exportar CSV/JSON/SVG/PNG | Migrado | Browser. Filtros AC/DC e temperatura, cálculo e exportações. Comparação antes/depois passou. |
| CHG-08 | Calculadora e janela baixa SOC | Carregamentos → Curva pessoal | A | Energia → Charging Lab → Simulador | L2/3 | Alternar curva/manual, comparar 4,5 e 11 kW, validar limites; 0–10% observado quando existem leituras completas | Migrado | Browser. 0–10% sem cobertura, 4,5 e 11 kW e custo zero. |
| CHG-09 | CSV/JSON de simulação e APIs | Calculadora | A | Energia → Charging Lab → Exportar cenário | L3 | Tipos AC/DC, bandas e limites; fragmentos DC de fornecedor só com cobertura exigida | Migrado | Browser. JSON e CSV dos cenários AC e DC. |
| CHG-10 | Estratégias e velocidade de recuperação | Carregamentos | A | Energia → Charging Lab → Estratégias | L2 | Segregar AC/DC, testar amostra única sem índice e mediana de referência | Migrado | Browser. Tabela AC/DC. Suite de estratégias. |
| BAT-01 | Autonomia, capacidade, confiança e histórico | Bateria | S/A | Energia → Bateria | L1/2 | Comparar capacidade/SOH, observação e referência; null separado de zero; atualizar ao alterar período | Migrado | Browser. Capacidade útil estimada e publicada, confiança, amostra, diferenças e ausência de referência. Paridade da estimativa. |
| BAT-02 | Modelo/versão de veículo | O meu carro / Bateria | S/A | Definições → O meu veículo | L2 | Salvar variante e referência personalizada, descarregar/reabrir .xpeng | Migrado | Browser. Definições → O meu veículo atualiza os dois modos. Testes das 14 variantes, fontes e versão personalizada. |
| BAT-03 | Exposição observada e ciclos | Bateria → Utilização | A | Energia → Bateria → Utilização | L2/3 | Ciclos = energia/capacidade; exposições nunca superiores à cobertura; recuperar dados históricos por mês | Migrado | Browser. Cobertura observada. Suite e paridade térmica. |
| BAT-04 | Temperatura, SOC, eficiência e capacidade técnica | Bateria | A | Energia → Bateria → Medições | L3 | Mesma série, unidade, cobertura e estados vazios para cada campo | Migrado | Paridade. Falta inspeção visual de cada série com cobertura total. |
| BAT-05 | Investigação de perdas em estacionamento | Bateria | S/A | Energia → Bateria → Estacionamento | L2/3 | Observação por paragem, energia, tempo, confiança e perda no período | Migrado | Suite de estacionamento. Falta inspecionar gráfico real de intervalos no browser. |
| BAT-06 | Simulador de autonomia | Bateria | A | Energia → Simuladores / Bateria | L2 | Caso 80→10%, capacidade alterada, consumo médio/velocidade e falta de dados | Migrado | Browser. Capacidade, reserva, velocidade e temperatura. |
| BAT-07 | Relatório PDF de bateria | Bateria Simples | S | Energia → Bateria / relatório contextual S | L3 | PDF local bilingue com referência, data, capacidade e limitações da estimativa | Acesso preservado | Suite PDF bilingue. Browser. Abertura do painel de bateria. |
| OWN-01 | Pressão e observações | Pneus | A | O meu XPENG → Pneus | L2/3 | Alternar bar/psi, comparação entre eixos e sinais parciais | Tema comum | Suite de pneus e de unidades. Falta repetir todos os estados visuais. |
| OWN-02 | Tendências mensais e contexto de condução | Tendências | A | Energia → Tendências e ligação de Condução | L2 | Comparar séries mensais e distribuição estimada por padrão | Acesso por Energia | Suite de tendências mensais. Browser. Abertura de Tendências. |
| OWN-03 | Versões e impacto XOS | Tendências | A | O meu XPENG → Impacto XOS | L2/3 | Registar, comparar 7/14/30, confirmar exclusão da data da atualização e restauro | Migrado | Browser. Registo e comparação; acesso desde Tendências. |
| OWN-04 | Tarifas e categorias | O meu carro / O meu XPENG | S/A | O meu carro ou O meu XPENG → Tarifários de eletricidade | L2 | Criar e editar tarifas fixas e horárias, mudar ativa e conferir custos com fusos/moedas | Migrado | Suite de metadados e custos. Browser. Entrada de tarifas. |
| OWN-05 | Lembretes por data/odómetro | O meu carro / O meu XPENG | S/A | O meu XPENG → Lembretes | L2 | Criar, marcar e remover vários tipos; estado coerente e guardado | Migrado | Browser. Criar e concluir lembrete com data, confirmar no histórico reposto, reabrir e remover. Suite de metadados. |
| OWN-06 | Configurações e custo de utilização | O meu XPENG | A | O meu XPENG → Configurações e Custos | L2/3 | Condições datadas, moedas, despesas, cobertura, não somar compra e depreciação, restauro .xpeng | Migrado | Browser. Configuração e custo manual inscritos no histórico. |
| ANA-01 | Estúdio de gráficos pessoais | Os meus gráficos | A | Ferramentas → Os meus gráficos | L3 | Criar todos os tipos, conservar séries, ordem, preview, exportação/restauro e pesquisa | Tema comum | Browser. Criar e editar gráfico de totais diários, confirmar o gráfico no `.xpeng` reposto. Suite de tipos e definições. |
| ANA-02 | Relatório de utilização e CSV | Relatórios | A / ligação S | Ferramentas → Relatórios | L3 | Gerar PDF com/sem mapa, custos, destaques e gráficos; verificar filtros e ficheiro CSV | Tema comum | Browser. Descarregar PDF com gráfico personalizado e CSV do resumo. Suite PDF e CSV e paridade do resumo. |
| DAT-01 | Entrada e importação incremental | Entrada, Dados, O meu carro | S/A | Entrada e Ferramentas → Dados | L1/2 | ZIP único, vários ZIP, duplicados, ZIP+.xpeng, erro, cancelar, seleção por teclado | Migrado | Browser. ZIP múltiplo, duplicado, atualização e restauro do histórico. |
| DAT-02 | GPX/CSV/ZIP GPS e retenção | Dados | S/A | Ferramentas → Dados → Percursos | L2/3 | Importar, aparar, deduplicar, atualizar correspondência e preservar percursos recentes | Acesso preservado | Browser. Importação GPX e mapa. Suite de retenção e deduplicação. |
| DAT-03 | Exportação e restauro .xpeng | Dados, O meu carro, Entrada | S/A | Ferramentas → Dados → Histórico | L1/2 | v8 segmentado com datas, metadados e longo histórico; formatos antigos suportados | Acesso preservado | Browser. Exportação e restauro. Suite de versões e paridade do histórico fornecido. |
| DAT-04 | IndexedDB e lembrete de importação | Dados e O meu carro | S/A | Ferramentas → Dados → Neste dispositivo | L2 | Opt-in, reabrir, remover só a cópia, restauro desativado por omissão, cadência 7–30 dias | Acesso preservado | Browser. IndexedDB e restauro. Suite de lembretes. |
| DAT-05 | Drive, back up e restauro | Entrada e Dados | S/A | Ferramentas → Dados → Google Drive | L2 | Mocks, conta dedicada de teste posteriormente, desconexão, expiração, atualização, permissões e preservação do último backup | Acesso preservado | 99 chamadas Drive simuladas. Sessão OAuth real requer conta de teste dedicada. |
| DAT-06 | RAW e GPX originais em Drive | Dados | S/A | Ferramentas → Dados → Originais | L3 | Opções independentes, seleção por cobertura, deduplicação, download e envio ao lixo | Acesso preservado | Mocks Drive e testes de retenção. Falta revisão com conta de teste. |
| DAT-07 | Qualidade, lacunas e cobertura | Qualidade / Dados | A | Ferramentas → Dados e qualidade | L2/3 | Ver cobertura por família e dia, odómetro, sinais e alertas; dispensar/restaurar sem alterar telemetria | Acesso por Ferramentas | Suite de cobertura e dispensas. Falta inspeção das lacunas no browser. |
| DAT-08 | Centro de proteção e exportação consolidada | Dados Avançado | A | Ferramentas → Dados → Proteção / Exportações | L3 | Frescura e cobertura coerentes; três CSV e manifesto, SHA-256, progresso/memória e erro | Acesso por Ferramentas | Suite de proteção e CSV consolidado. Falta repetir todos os estados de erro na UI. |
| SYS-01 | Estado vazio, progresso e erro | Todas as superfícies | S/A | Junto da ação ou métrica afetada | L1–3 | Espera/zero/indisponível distintos; testar diversos focos, cancelamento e mensagem com solução | Migração transversal | Browser. Entrada vazia, ZIP inválido com alerta e importação posterior. Suites de importação e estados de série. |
| SYS-02 | Privacidade e comunicação externa | Entrada, análise, Drive e mapas | S/A | Fronteiras existentes | L1–3 | Sem pedidos novos e sem transmissão de telemetria; mapa e Drive só nas ações já existentes | Contratos preservados | Browser com interceção de pedidos, auditorias de dependências e ficheiros. Drive simulado. |

Cada ensaio de uma migração aprovada deve indicar versão, fixture, ação, resultado observado e evidência. As linhas com métricas exigem equivalência numérica para os mesmos dados e valores de filtros. As linhas com estado persistente exigem a sequência guardar → fechar/reabrir → confirmar, além de verificação de erro. Os protótipos usam dados fictícios e demonstram padrões de utilização.

## 3.1 · Histórias e qualidade

| Acesso | Âmbito | Verificação |
|---|---|---|
| Visão geral → Explorar | Ambos os modos, histórico inteiro, seleção independente do filtro do painel | Ano e mês, pausa, teclado, imagem sem dados de localização, recordes com ligação ao detalhe |
| O meu carro ou Ferramentas → Qualidade, e Definições | Cobertura local, metadados dos originais e ligação à recuperação de leitura | Nenhum percurso de escrita novo, preferências isoladas pelo canal |
| Definições → Novidades | Uma apresentação por versão e perfil, depois do tutorial | Reabertura manual e preferência para ocultar a história diária |

### Beta 3
- Visão geral → Neste dia. Usa o mesmo controlo de ocultação da história do dia e respeita a data local.
- Explorar → Todo o histórico. Inclui os anos observados, progresso, resumo e PNG sem datas exatas.
- Explorar → Recordes pessoais → Conquistas pessoais. Painel expansível, datas de confirmação e progresso para objetivos por atingir.
