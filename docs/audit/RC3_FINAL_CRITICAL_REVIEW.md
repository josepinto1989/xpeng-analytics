# XPENG Analytics 3.0 · Revisão crítica final

**NO-GO para publicação · 14 de dezembro de 2026**

**Na simulação, o cliente da RC3 enviou o histórico, o ZIP original e o GPX mesmo depois de as pastas passarem de privadas a partilhadas.** A autorização identificava apenas a conta A. Outros leitores podem receber dados do veículo e percursos sem encriptação. Não há evidência de divulgação real. Recomendo suspender a publicação com Drive ativo até resolver este risco.

| Correção | Parecer | Motivo decisivo |
|---|---|---|
| P0-01 · Ambientes e concorrência | **Correção validada com condições** | A separação de chaves e o controlo de revisões funcionaram. É necessária uma origem pública distinta. Versões antigas abertas continuam a poder gravar. |
| P0-02 · Google Drive | **Novo problema identificado** | A mudança de conta passou em simulação. A conta autorizada não determina quem pode ler o destino. |
| P0-03 · Recuperação | **Correção validada com condições** | As duas cópias foram recuperadas byte a byte e reabertas em 3.0. É preciso exportar após editar e validar nos dispositivos reais. |

## Candidato e evidências

**Commit examinado** — `adbd70706fca644833fe97d5e08d433d27c70442` · `3.0.0-rc.3` · `codex/critical-remediation-rc3`. O clone `technical-audit` estava limpo, com um único worktree em `456953e613583107efb09985585a74a889d5900f`. Só documentação e provas distinguem os commits. Árvore `web` idêntica, `962905eb85bf1559d7df8e08c752df9380aaa2f6`.

O `origin` técnico é o clone local RC2, branch `codex/rc2-visual`. A raiz XPENG é outro repositório, `main` em `23ff47e`, com alterações prévias intactas. Cada um tem um worktree. No GitHub, [staging main](https://github.com/josepinto1989/xpeng-analytics-staging/commit/5a179936450a207e51922650d7cdef11da64b552) continua em `5a17993` e [produção main](https://github.com/josepinto1989/xpeng-analytics/commit/c1a8d4e94630c985a7588d706d5a8552710da491) em `c1a8d4e`. Ambos os workflows Pages reportaram sucesso. Não se compararam os bytes servidos publicamente.

[Resultados da revisão](evidence/rc3-final-critical-results.json) · [Manifesto dos pacotes](evidence/rc3-builds.json) · [Provas anteriores reutilizadas](evidence/rc3-results.json) · [Guia manual](RC3_MANUAL.md). Conferidos os SHA-256 dos três ZIP e das 131 entradas, mais o kit com oito amostras e guia. Onze testes do projeto e o resgate autónomo passaram. As verificações adicionais estão discriminadas abaixo. Apenas dados sintéticos e perfis novos. Sem alteração do produto, autenticação ou publicação.

## P0-01 · O que fica separado

`313adce` e `5959fb8`. Em `environment.js`, `vite.config.js` e `pages.yml`, produção exige escolha explícita e caminho público permitido, ou simulação local. Oito combinações passaram. Staging e resgate têm zero IDs OAuth compilados. O staging prefixa com `staging.` a base e as chaves de tema, idioma, modo, tutorial, avisos, retenção, lembretes e Drive. Histórico, GPS e registo RAW seguem a base. Os originais pendentes ficam em memória por separador.

Produção conserva `xpeng-analytics-local` v1 → `history` → `active`. O histórico 2.8 abriu sem importação nem migração. Gravar, esquecer e restaurar no staging preservou o hash e as preferências de produção. Em `persistent-history.js` a comparação e a escrita ou eliminação partilham a transação. Duas criações produziram uma gravação e um conflito. O separador atrasado não conseguiu eliminar a cópia nova e manteve a exportação disponível.

**Limites.** A [origem](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy) depende de protocolo, servidor e porta. Caminhos partilham armazenamento, quota e limpeza. Não se observaram Service Workers nem Cache Storage. Uma página antiga em memória ou cache HTTP pode ignorar os prefixos e a revisão. Registos 2.8 usam data, tamanho e contagem provisórios. Não há reconciliação automática. Preferências podem refletir a última escrita. Fechar versões antigas após exportar e confirmar a versão reaberta.

## P0-02 · Conta e destinatários

`3aecb8b` e `5959fb8`. O cliente exige [permissionId](https://developers.google.com/workspace/drive/api/reference/rest/v3/User), limita o acesso a [drive.file](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) e associa os destinos à conta. Token e consentimentos ficam em memória. Nova sessão invalida a anterior entre separadores. Trocar histórico desliga o automático. O consentimento refere-se à sessão e ao histórico ativo, sem vínculo permanente ao ficheiro.

**Passou em simulação.** Ligar B e cancelar resultou em zero envios. A exportação de A chegou depois de B se ligar noutro separador. Houve zero escritas em ambas. Substituir o G9 de B pelo G6 desligou o automático sem envio. As suites cobriram respostas tardias, pesquisa, blocos, RAW, GPS, restauro, falta de identidade, expiração, 401, quota e limitação. O ensaio XOS produziu três envios e um restauro sem reenvio. Cada gravação cria outro objeto. Um pedido já entregue pode concluir em A. Permanece por validar a revogação real e a atualização das listagens Google.

### Bloqueio crítico · A pasta pode ter outros leitores

- **Prova.** Com a conta A e autorizações separadas, o simulador recebeu 41 095 B de `A-30.xpeng`, 99 299 B de `A-original.zip` e 3 342 B de `A-GPS.gpx`. Repetiu o resultado em destino partilhado e ao mudar a partilha após autorizar em privado. Zero consultas de titular ou partilha. A credencial manteve-se em A. A [herança de permissões do Drive](https://developers.google.com/workspace/drive/api/guides/manage-sharing) explica a possível exposição. A leitura por terceiros não foi testada.
- **Causa.** `App.jsx:1104–1111` confirma conta e tipo. `google-drive.js:342–452` aceita pastas por ID ou nome e pode adotar o pai do último backup. Não verifica que o destino continua privado. A sincronização pode assim expor novas viagens sem outra decisão.
- **Proposta, sujeita a autorização.** Antes de iniciar cada envio, verificar titular, partilha e localização da pasta efetiva e das subpastas. Recusar destinos partilhados, movidos para fora da hierarquia prevista ou inconclusivos. Suspender a fila e orientar para uma pasta privada, sem alterar permissões nem apagar cópias. Usar os [campos disponíveis da API](https://developers.google.com/workspace/drive/api/reference/rest/v3/files), sem alargar o âmbito. Uma verificação prévia não impede partilhas posteriores feitas no Drive.
- **Aceitação.** Pasta privada válida permite apenas os tipos consentidos. Pasta partilhada, movida, de outro titular ou de acesso incerto, inclusive após ativar o automático, produz zero novos envios de conteúdo e aviso claro. Verificar os três tipos, versões anteriores e duas contas reais de teste. Se a API não permitir comprovar privacidade, manter a escrita suspensa.

## P0-03 · Recuperar em 3.0

`4620d17` e `a69d3f6`. Uma transação abortada preservou ambas as revisões. O resgate de staging não criou base permanente no perfil vazio. Descarregou **54 681 B atuais e 41 889 B anteriores**, idênticos às entradas. O pacote autónomo de produção funcionou sem a aplicação, com reabertura e nova exportação noutra origem. Preservados XOS, seguro, tarifa 00–06, configuração, perfil e capacidade do Personal EV Model, notas, categoria de carga, lembrete, gráfico, grupo, GPS e registo RAW. Este registo não contém os ZIP originais.

A reconstrução de v7 para v8 conservou duas viagens e 6,5 km. A filtragem por datas aceitou cada fonte isolada, mas o motor recusou ambas as reconstruções incompletas com `missing_raw_sources`. As cópias exatas protegem extensões desconhecidas. Reexportar pode normalizar valores, descartar extensões de listas sem identificador reconhecido ou deixar notas sem associação após unir viagens. WebKit Windows conservou 40 924 B nos dois contextos. Safari físico continua pendente.

**Em incidente.** Parar envios, exportar cada sessão ainda aberta e evitar novas escritas. No mesmo perfil e origem, abrir `recovery.html`, procurar e descarregar Atual e Anterior. Verificar ambas num perfil limpo com 3.0 compatível. Se a aplicação não arrancar, o responsável pode, após aprovação, servir apenas o pacote de resgate na origem original. Os botões dispensam ferramentas técnicas. A página não certifica o conteúdo nem recupera edições que ainda só estavam em memória. Há só uma geração anterior, e eliminar o histórico remove ambas. Guardar cópias externas antes e depois das edições. **Regravar em 2.8 voltou a perder XOS.** Recuperar em frente segundo o [plano de incidente](RC3_RELEASE_PLAN.md).

## Interações e riscos residuais

- Se a gravação local falhar por conflito, a atualização automática do histórico é cancelada. Originais autorizados podem já ter sido enviados antes da gravação local. Confirmar o Drive antes de repetir. O restauro usa um Worker provisório e só adota a resposta da sessão válida. Conservar versões distintas, sem pressupor fusão.
- **Aviso de conflito · gravidade média.** `Dashboard.jsx:2129` procura `error_persistent_history_conflict` ou `error_vehicle_mismatch`. O tradutor devolveu as próprias chaves em PT e EN. O painel local explica o conflito (`1844`), mas o alerta global pode deixar o utilizador sem perceber que precisa de exportar. Recomendo reutilizar as mensagens existentes no alerta. Aceitação em W2 e W4 com instrução audível e sem códigos. Os dados guardados permaneceram intactos.
- **Sete P1.** Veículo e CRC (01/07) e WebKit (06) voltaram a passar. Mantêm-se as provas de calendário, energia, meia-noite e duração (02–05), com o mesmo código. Se a correção tocar na fila ou no restauro, repetir apenas sessões Drive, RAW/GPS, XOS, conflito e recuperação afetados.
- **P2-01.** O texto secundário do ZIP tinha contraste 1,44∶1, com o mesmo aviso principal a 13,50∶1. Manter em acompanhamento. Intervir antes de publicar se W4 mostrar que o erro principal não é percetível.
- **P2-02.** Um único bit alterou Test-2 para Test-3 sem rejeição. No bloco comprimido, a alteração foi recusada. Há risco real de corrupção silenciosa de metadados. Conservar originais, conferir SHA-256 externo quando disponível e comparar campos ao restaurar. Planear integridade global compatível, sem mudar agora o v8. Um checksum isolado não autentica a origem.

## Staging independente e Drive de teste

1. **Conter o staging antigo após autorização.** Suspender a publicação automática do repositório antigo. Substituir o conteúdo por aviso estático em `index.html` e `404.html`, sem JavaScript, redirecionamento automático, recursos externos ou limpeza de armazenamento. Pedir exportação das sessões abertas antes de as fechar. Validar o aviso em perfil vazio e retirar ligações antigas. Manter o aviso ou despublicar depois. Nunca restaurar a RC2 como reversão.
2. **Escolher GitHub Pages numa organização gratuita distinta.** Exemplo sujeito a disponibilidade, `https://xpeng-analytics-test.github.io/`. Criar, só com autorização, uma organização dedicada e o repositório público homónimo. Exigir nome de servidor diferente do de produção. [Pages gratuito](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) reutiliza o build estático e as Actions. Limites de [1 GB para o site e 100 GB/mês indicativos de tráfego](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). Sem backend da aplicação, analytics ou telemetria. O alojamento regista IP para segurança. Uma alternativa é outro alojamento estático gratuito com subdomínio próprio, à custa de um segundo fornecedor.
3. **Publicar apenas com aprovação.** Na cópia de staging, restringir `pages.yml` ao nome exato do novo repositório e a `workflow_dispatch`. Fixar `VITE_RELEASE_CHANNEL=staging`, ID Google vazio e sem etapa design-lab. Usar o commit aprovado, lockfile, testes e [artefacto Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). O build usa caminhos relativos. Confirmar zero IDs OAuth, faixa staging, armazenamento vazio e Drive indisponível. Guardar hashes e o último artefacto aprovado. Reverter nesse host para esse artefacto isolado ou aviso estático.
4. **Privacidade dos mapas.** `Dashboard.jsx:592` e `Replay.jsx:68` pedem mosaicos externos que podem revelar a área consultada. Para staging estritamente local no tratamento dos dados, aplicar no empacotamento uma política de conteúdo que limite imagens e ligações a `'self' data: blob:` e impeça scripts externos. Verificar ausência de pedidos externos também ao abrir mapas. O fundo cartográfico remoto ficará indisponível. Esta adaptação proposta exige aprovação e novos hashes. Não autorizar o novo domínio no OAuth de produção.
5. **Validação real separada.** [Arranque local](../../tmp/rc3-validacao-local/Iniciar.cmd) preparado e parado. Opção 1 em `127.0.0.1:4176`, opção 2 com canal de produção em `127.0.0.1:4175`, opção 3 de resgate na porta 4175. Verificados isolamento, botão Drive com ID fictício e rejeição do cliente de produção. Para D1–D6 é necessário um projeto Google de testes com Drive API ativo, ecrã externo em teste, só A/B, cliente Web e [origem JavaScript exata](https://developers.google.com/identity/protocols/oauth2/javascript-implicit-flow) `http://127.0.0.1:4175`, sem caminho nem segredo. Fornecer apenas o ID público no arranque. Não se criou projeto nem se validou OAuth real. A porta local não serve dispositivos remotos.

## Ações para levantar o bloqueio

1. Autorizar uma correção limitada ao destino Drive. Validar a matriz de permissões, o aviso de conflito e a regressão afetada. Registar o novo commit e atualizar pacotes, arranque e hashes. A presente evidência refere-se apenas à RC3 indicada.
2. Autorizar separadamente a contenção da RC2 e a disponibilização de staging isolado. Verificar origem, privacidade e reversão antes de distribuir o endereço.
3. Executar [W1–W4, D1–D6 e os testes físicos](RC3_MANUAL.md). Registar indisponibilidades. Safari macOS é complementar. Não marcar cenários de interrupção ou sobreposição como passados sem os observar.
4. Rever apenas as provas em falta. Se os bloqueios forem resolvidos, confirmar novamente a origem e os dados de produção, cliente OAuth, manifesto e pacote de resgate. Pedir autorização distinta para produção **antes** de atualizar `main`, que aciona publicação automática.

O congelamento mantém-se. Os workflows e os pacotes originais estão intactos. A decisão de não desenvolver a 2.8.1 substitui a recomendação anterior.
