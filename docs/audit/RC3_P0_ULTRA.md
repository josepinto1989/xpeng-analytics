# Revisão Ultra · três limites de proteção

**Revisão proposta, ainda não executada.** Examinar `git diff 86affc4 adbd707 -- web/src web/scripts .github`. Evitar repetir a auditoria visual. Nenhum dado pessoal é necessário.

## P0-01 · origem, chaves e gravação concorrente

- Em environment.js, vite.config.js e pages.yml, o canal de produção exige escolha explícita e origem/caminho permitidos ou simulação em loopback. Na nova build de staging o cliente OAuth foi omitido. IndexedDB, tutorial, tema, observações, lembretes e preferências usam o prefixo staging. A base de produção continua xpeng-analytics-local, versão 1, store history, chave active. Não há migração de dados partilhados.
- Em persistent-history.js, comparar a revisão lida com a atual antes de escrever ou eliminar na mesma transação. Identificador aleatório por nova escrita. Para uma entrada anterior à RC3 sem revisão, usar data, comprimento e número de importações. Verificar criação simultânea, conflito ao esquecer e tentativa de gravação por uma versão antiga. A 2.8 não respeita esta comparação.
- Rever a separação de origem como condição operacional e a recuperação quando há quota para apenas uma cópia. O staging não pede persistência global. Um script da mesma origem, um separador RC2 já aberto ou a limpeza do site fora da aplicação continuam a escapar à separação por nomes.

## P0-02 · sessão, autorização e efeitos tardios

- Em google-drive.js, cada tentativa tem um token e AbortController próprios, valida a sessão entre pedidos e usa [about.get](https://developers.google.com/workspace/drive/api/reference/rest/v3/about/get) com [user.permissionId](https://developers.google.com/workspace/drive/api/reference/rest/v3/User). O ID e os identificadores de destino podem ficar no armazenamento local. O nome, o email e o token ficam em memória. O âmbito continua drive.file.
- Em App.jsx, uma ligação não autoriza envio. Guardar exige confirmação do destino. Atualização, ZIP e GPS têm autorizações independentes. Troca de conta, substituição de histórico e reset suspendem o envio. Uma nova tentativa escreve uma marca de sessão partilhada pelos separadores. Pedidos atrasados não podem retomar com outro token. Um pedido já entregue pode concluir na conta antiga. HTTP 401 invalida a sessão, parte indispensável de P0-02.
- Cada gravação cria um novo ficheiro. A listagem inclui versões anteriores, tem paginação e usa primeiro a versão mais recente. A aplicação evita decidir que dois ZIP diferentes são intercambiáveis só por coincidirem as datas. Confirmar comportamento com contas reais de teste, incluindo latência de pesquisa, tokens expirados, exceções de quota e sobreposição temporal entre dois veículos. A criação separada protege os bytes, mas não reconcilia edições concorrentes.
- Exercitar test-drive-sessions, test-google-drive, check-rc3-accounts e check-rc3-drive. Rever em particular a fronteira entre a exportação no Worker e o envio, a resposta de uma reconstrução interrompida e as chamadas que atravessam o limite de validade do token.

## P0-03 · compatibilidade e incidente

- O contentor permanece v8. Em native-engine.js o manifesto de entrada mantém extensões fora dos cálculos. A exportação sobrepõe os valores validados e volta a associar registos por identificador, chave ou digest. As referências a offsets dos formatos legados não podem ser copiadas para o índice segmentado. A recuperação byte a byte é a garantia para dados futuros desconhecidos. Inspecionar especificamente listas sem identificador, limites dos validadores e referências a dois fragmentos anotados que se tornam numa única viagem.
- A transação local mantém active e previous. A página de recuperação independente recusa criação de base, lê em modo readonly e exporta sem desserializar. Verificar o pacote mínimo, a mesma origem e a alternativa de recuperação em frente. O ficheiro anterior só cobre uma geração. Exportar cópias independentes antes e depois de editar.
- Comparar test-forward-recovery com XPENG_28_ENGINE, check-rc3-isolation e check-rc3-webkit. Em Windows, o comprimento do Blob composto variou após reabrir na RC2. A RC3 usa partes binárias em WebKit. Confirmar memória, quota, fecho completo e reabertura em dispositivos Apple reais.
