# RC4 · Guia de validação manual

**Por executar.** Usa apenas perfis de teste sem sincronização do navegador, contas de teste A e B e dados sintéticos. Nunca abras o staging antigo. Não limpes dados do site nem escolhas **Eliminar histórico guardado**. O ficheiro `.xpeng` contém dados sem encriptação.

## Preparação

1. Extrai só o ZIP exterior [RC3-amostras-sinteticas.zip](../../tmp/rc3-adbd707/RC3-amostras-sinteticas.zip). Na pasta `synthetic` há oito amostras e uma cópia antiga do guia. Segue esta versão. Mantém os ZIP interiores fechados.
2. Em Windows, abre [Iniciar.cmd](../../tmp/rc4-validacao-local/Iniciar.cmd) com duplo clique. Deixa a janela aberta. **1** inicia [Staging local](http://127.0.0.1:4176/), com faixa de testes e Drive indisponível. **2** inicia [Validação Drive](http://127.0.0.1:4175/) e pede o ID público de teste. **3** abre só o resgate da validação na mesma porta da opção 2. Para alternar entre 2 e 3, encerra primeiro a opção em uso com Ctrl+C. Não introduzas palavras-passe na janela. Se faltar o ID, faz já os testes da opção 1.
3. No Chrome, usa o ícone de perfil → **Adicionar** → continuar sem conta. Escolhe português e **Avançado**. Depois de importar, abre **Adicionar mais dados** para guardar no dispositivo, exportar, substituir ou ligar o Drive. Para consultar XOS, abre **O meu XPENG** → **Impacto das atualizações XOS**. Espera sempre pelo fim da gravação.
4. Regista por teste a versão da aplicação e do sistema, navegador, resultado (passou, falhou ou pendente) e primeiro passo que falhou. Não guardes emails, tokens nem capturas de contas. **Interrompe o teste se houver envio inesperado, perda, falha de integridade ou conflito imprevisto.** Exporta cada sessão aberta com um nome diferente antes de recarregar e guarda as duas cópias de recuperação.

Os testes **obrigatórios** devem passar no candidato a publicar. Os de equipamento exigem acesso ao dispositivo indicado. Se faltar, deixa-o pendente e combina uma execução com alguém que o tenha. Os **complementares** acrescentam confiança. Confirma que a aplicação mostra 3.0.0-rc.4. O kit da RC3 continua válido.

## Windows · Chrome

### ☐ W1 · Abrir, editar e reabrir · Obrigatório

No **Staging local**, em perfil novo, abre `A-28.xpeng`. Espera um G6 com duas fontes e dois percursos. Exporta o histórico como `antes.xpeng`. Ativa **Guardar este histórico neste dispositivo**. Regista a versão XOS `Ensaio` em 11/12/2026 e exporta como `depois.xpeng`. Fecha todas as janelas desse perfil e volta ao mesmo endereço. Abre também a exportação noutro perfil novo. Ambos devem mostrar o mesmo carro, percursos e edição. Se o primeiro perfil pedir nova importação ou perder a edição, falhou. Guarda o original intacto.

### ☐ W2 · Incremento, conflito e ficheiros recusados · Obrigatório

Abre `A-30.xpeng` num **novo perfil de Staging local**. Confirma G6, dois percursos, Test-2 em 11/12, seguro de 25 € e tarifa 00–06. Ativa a gravação local e duplica o separador. No primeiro, adiciona `A-plus.zip` e confirma o mesmo veículo. Espera três fontes, incluindo dia 13. No segundo, altera a versão XOS para `Conflito`. Deve aparecer um aviso para exportar. Exporta esse separador **antes** de o recarregar. Devem voltar as três fontes e Test-2. Um código incompreensível no lugar do aviso é uma falha de comunicação.

No primeiro, tenta adicionar `A-crc-error.zip` e depois `B-G9.zip`, um de cada vez. Nunca confirmes que o G9 é o mesmo carro. Espera recusa clara, seletor reutilizável e G6 inalterado. Exporta e verifica as três fontes noutro perfil, sem ativar a retenção. Uma importação bem-sucedida destes ZIP, dados em falta ou erro ilegível é falha.

### ☐ W3 · Recuperar sem a aplicação · Obrigatório

Após W2, no mesmo perfil, abre [Recuperação do staging local](http://127.0.0.1:4176/recovery.html). Escolhe **Procurar cópias locais**. Descarrega **Atual** e **Anterior** separadamente. Abre cada ficheiro num perfil limpo com o Drive desligado. Espera três e duas fontes, respetivamente, com Test-2, custos, tarifa e GPS. O original deve continuar a abrir. Se faltar uma cópia após as duas gravações, houver erro ou os dados divergirem, falhou. Esta página apenas descarrega os ficheiros. Nunca os voltes a gravar em 2.8.

### ☐ W4 · Teclado, leitura e ampliação · Obrigatório

No **Staging local**, com `A-30.xpeng`, usa o menu ⋮ do Chrome para ampliar a 200%. Liga o Narrador com Windows+Ctrl+Enter. Percorre **Adicionar mais dados**, edição XOS, erro de `A-crc-error.zip` e recuperação com Tab, Shift+Tab, Enter e Escape. Quando a opção 2 estiver disponível, repete a navegação no Drive até ao pedido de confirmação e cancela. Espera foco visível, nomes e erros anunciados, botões alcançáveis e regresso ao ecrã anterior sem gravação. Marca falha se ficares preso, só houver cor, texto cortado ou códigos sem explicação. Repõe o zoom com Ctrl+0 e desliga o Narrador pelo mesmo atalho.

## Google Drive real · Duas contas de teste no Windows

### Configurar o cliente de testes uma única vez

1. Na [consola Google Cloud](https://console.cloud.google.com/), seleciona um projeto exclusivamente de testes, sem faturação adicional. Se faltar, cria-o apenas quando autorizado. Em **APIs e serviços → Biblioteca**, ativa **Google Drive API**.
2. Em **Google Auth Platform**, configura **Branding** com um nome reconhecível. Em **Audience**, escolhe **External**, estado **Testing**, e adiciona apenas A e B em **Test users**. Em **Data Access** usa apenas `https://www.googleapis.com/auth/drive.file`.
3. Em **Clients → Create client**, escolhe **Web application**. Em **Authorized JavaScript origins** introduz exatamente `http://127.0.0.1:4175`. Não incluas barra final, domínio público, porta 4176 ou URI de redirecionamento.
4. Copia apenas o **Client ID** terminado em `.apps.googleusercontent.com`. Escolhe 2 em **Iniciar.cmd**, cola o ID e abre o endereço indicado num perfil de testes. Nunca introduzas o segredo. Se o Google recusar a origem, verifica o projeto, as contas e a porta. Não alargues o acesso.

**Só na opção 2 e com o projeto de testes preparado.** Usa duas contas descartáveis, inicialmente vazias e com espaço, e um perfil de navegador exclusivo. Verifica o endereço da conta em cada confirmação e em cada Drive. Mantém as pastas privadas. O acesso pedido deve limitar-se aos ficheiros da aplicação. Recusa acesso a todo o Drive. Não uses o cliente público de produção. Regressa a **Adicionar mais dados** para ver as opções de cópia.

### ☐ D1 · Separação, consentimento e versões · Obrigatório

Com W2 guardado na porta 4176, abre **Validação Drive** no mesmo perfil, na porta 4175. Deve começar vazia. Abre `A-30.xpeng`, ativa a gravação local, liga A e cancela **Guardar no Drive**. Verifica que não apareceu ficheiro. Confirma depois o envio para A, ativa **Atualizar automaticamente enquanto estiver ligado** e adiciona `A-plus.zip`. Espera duas cópias em A, com duas e três fontes. A primeira deve continuar disponível. Nenhum original ou ficheiro em B. Uma cópia ao ligar, ao cancelar ou uma versão substituída é falha.

### ☐ D2 · Mudar a conta e interromper uma operação · Obrigatório

Fecha o separador com automático ativo, reabre **Validação Drive** e liga B com o G6 ainda aberto. Não autorizes envios. Confirma que as três opções estão desligadas. Cancela Guardar e verifica B vazia. Volta a ligar A, inicia outra cópia confirmada do G6 e liga B num segundo separador do mesmo perfil. Se terminar demasiado depressa, regista a sobreposição como não observada. Uma operação já entregue pode terminar em A. Espera suspensão da sessão antiga e zero ficheiros em B.

No separador ligado a B, escolhe **Substituir por um histórico .xpeng** com `B-30.xpeng`. Confirma a substituição apenas depois de exportar o G6. Só depois de confirmar Guardar para B deve surgir um G9 com uma fonte, sem GPS. Verifica que o histórico da porta 4176 continua G6. Qualquer conteúdo de A em B ou envio sem nova autorização é falha crítica.

### ☐ D3 · ZIP e GPS separados · Obrigatório

Em novo perfil da **Validação Drive**, importa `A-original.zip` e acrescenta `A-GPS.gpx`. Liga A, com atualização automática desligada. Ativa **Arquivar os ZIPs originais da XPENG** e verifica apenas o ZIP em **Raw Files**. Autoriza depois **Arquivar também os ficheiros GPS**. Verifica o GPX em **Original GPX files**. Repete as importações após atualizar a listagem. Espera um exemplar por conteúdo. Descarrega os originais e compara os tamanhos. O ZIP tem 99 299 bytes e o GPX tem 3 342 bytes. Falha se um tipo for enviado antecipadamente, faltar, se repetir ou mudar de tamanho. Nunca apagues as cópias.

### ☐ D4 · Rede, revogação e restauro · Obrigatório

Na **Validação Drive**, usa A com `A-30.xpeng` e duas versões já confirmadas. Desliga o Wi-Fi durante uma nova cópia e volta a ligar. Se a operação tiver acabado antes, anota que não houve interrupção. Confere a lista antes de repetir. Admite falha clara ou conclusão em A. Revoga o acesso **apenas à aplicação de teste** nas ligações da conta Google A. A tentativa seguinte deve pedir nova autorização ou indicar a falha. Não escolhas B para a retoma.

Num perfil vazio, usa **Abrir do Drive** com A. Em **Cópia guardada**, escolhe **Abrir esta cópia** para cada uma das duas versões de D1. Compara fontes e datas, dois percursos, Test-2, 12 linhas de impacto, custo e tarifa. As opções devem ficar desligadas e não deve surgir nova cópia por restaurar. Falha se houver sucesso falso, reenvio, versão inacessível ou restauro parcial.

### ☐ D5 · Privacidade da pasta · Obrigatório

1. Na opção 2, com A, usa só dados de teste. Se começares sem pasta, a primeira gravação confirmada de `A-30.xpeng` cria **XPENG Analytics** na raiz de **O meu disco**. Usa essa pasta de D1. Não cries outra com o mesmo nome. No Drive, abre **Partilhar → Gerir acesso**. Confirma **Restrito** e apenas A, incluindo cópias e subpastas. Confirma uma gravação normal e exporta o histórico local.
2. Ativa a atualização automática para A. No Drive, partilha a pasta de teste apenas com B como leitor. As cópias já presentes ficam acessíveis a B. Anota o número de ficheiros. Não uses uma ligação pública.
3. Na aplicação, altera XOS para **Privado-4**. Tenta também **Atualizar cópia**. Espera aviso de suspensão e opções desligadas. Em A e B não deve aparecer nenhum novo ficheiro. Exporta e reabre o histórico local noutro perfil sem Drive. A edição deve existir.
4. Ainda com a pasta partilhada, repete D3 com os originais sintéticos. Não deve iniciar qualquer nova transferência. Repete a tentativa de gravação em A, desta vez com a pasta privada e uma cópia individual partilhada só com B. Espera o mesmo bloqueio.
5. Em A, remove manualmente o acesso de B a **todos** os itens do ensaio. Confirma **Restrito** e só A. Espera a atualização no Drive. Nada deve recomeçar sozinho. Confirma **Atualizar cópia** para A, reabre a nova versão e verifica Privado-4. Só então volta a ativar as opções pretendidas.

Falha se houver ficheiro novo durante a partilha, se o histórico local mudar sem pedido, se desaparecer uma cópia antiga ou se não conseguires voltar a gravar em privado. Se um alerta indicar mudança durante o envio, verifica o conteúdo já enviado antes de repetir.

### ☐ D6 · Resgate autónomo da configuração de produção · Obrigatório

Depois de duas gravações locais com `A-30.xpeng` e `A-plus.zip` na opção 2, exporta a sessão. Fecha o separador, encerra a opção 2, inicia a **3** e abre [o mesmo endereço](http://127.0.0.1:4175/) no mesmo perfil. Repete W3. Só devem aparecer os controlos de recuperação, sem login. Para verificar os dois ficheiros descarregados, usa um perfil limpo no staging local. A lista de ficheiros no Drive deve ficar igual. Falha se aparecer a aplicação completa, se faltar uma versão ou se a reabertura perder dados.

## Testes com equipamento físico

Usa o **novo endereço HTTPS de staging independente**, apenas depois de autorizado e confirmado pelo responsável. Ainda não está publicado. O endereço local do PC não funciona no telemóvel. Transfere só o kit sintético. Usa navegação normal, num perfil ou aparelho de testes. O Drive deve estar indisponível.

### ☐ Android físico · Chrome · Obrigatório com equipamento

Abre `A-30.xpeng`, guarda no dispositivo, consulta viagens, XOS e gráficos em retrato e paisagem. Exporta, fecha o Chrome por completo e regressa ao mesmo endereço. Adiciona `A-plus.zip`, exporta novamente e reabre a segunda cópia. Espera três fontes, dois percursos e Test-2. Falha se o seletor, a gravação ou o download não funcionar, se os controlos ficarem inacessíveis ou se os dados mudarem. Guarda ambos os ficheiros.

### ☐ iPhone ou iPad · Safari · Obrigatório com equipamento

Abre `A-28.xpeng`, ativa a gravação, regista XOS `Ensaio` em 11/12/2026 e exporta para **Ficheiros**. Fecha o Safari completamente e reabre. Acrescenta `recovery.html` ao endereço de staging terminado em `/` e repete W3. A atual deve ter a edição e a anterior deve antecedê-la. Noutro perfil normal sem retenção, abre a exportação e confirma GPS e edição. Falha se a cópia prometida faltar, aparecer erro de integridade ou não conseguires descarregar. Conserva os ficheiros mesmo em caso de falha.

### ☐ Mac · Safari · Complementar se disponível

Repete o teste do iPhone no novo staging com `A-28.xpeng`. Encerra o Safari com ⌘Q e reabre no mesmo perfil. Confere as duas versões e a edição. Regista falhas de persistência, integridade ou download. Não substituas o teste de iPhone ou iPad por este.

**Registo mínimo** — código do teste · dispositivo e versões · candidato · resultado · primeira diferença. Comunica apenas dados sintéticos. Consulta o [parecer e os passos de recuperação](RC4_READINESS.md).
