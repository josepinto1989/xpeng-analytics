# RC4 · Publicação e recuperação

1. Confirmar [parecer, commit e provas](RC4_READINESS.md). Conservar a RC3 original e os pacotes da RC4. Fechar versões antigas após exportar as sessões. Não limpar o armazenamento do navegador.
2. Obter autorização para [conter a RC2 e preparar o staging independente](../STAGING.md). Validar os hashes do canal correto, o aviso de staging, a origem independente, a política de recursos e Drive desativado.
3. Executar [validações manuais](RC4_MANUAL.md) em perfis sintéticos, incluindo D5. Exigir bloqueio em partilha e escrita normal quando privada. Se o âmbito drive.file não permitir verificar a pasta ou as permissões no Google real, manter as escritas bloqueadas e adiar a promoção com Drive. Usar exportação local e cópias externas privadas até resolver. Não pedir acesso total.
4. Só depois de aprovação específica para produção, confirmar versão, revisão, manifesto e cliente correto. Preservar domínio, caminho e base IndexedDB de produção. Alterar `main` ativa Pages. Conferir o artefacto efetivo e validar abertura, incremento, exportação e recuperação num perfil sintético separado.

## Se falhar

- Suspender a sincronização. Se houve uma transferência parcial, verificar no Drive quais os ficheiros presentes e a respetiva partilha antes de repetir. A aplicação não revoga permissões nem recolhe os bytes já entregues.
- Antes de atualizar, exportar o histórico. Depois de editar, exportar de novo. Em conflito guardar todas as sessões com nomes distintos antes de recarregar. Não eliminar a cópia guardada.
- Na mesma origem e perfil, abrir `recovery.html` e guardar **Atual** e **Anterior** separadamente. A página só lê transações concluídas. Não valida o conteúdo nem recupera edições em memória. Os originais RAW não substituem o histórico.
- Se a aplicação não arrancar, após aprovação substituir a aplicação pelo pacote autónomo de três ficheiros na mesma origem e caminho da produção. Abrir o índice. Não usar file:// ou outro domínio. O pacote não contém Drive.
- Restaurar cópias numa versão 3.0 compatível em perfil limpo com envio desligado. Comparar fontes, GPS, grupos, perfil, configurações, custos, tarifas e XOS. Corrigir em frente e revalidar antes de reativar. Nunca regravar o histórico 3.0 em 2.8 ou RC2. Não restaurar a RC3 com Drive ativo.
