# XPENG Analytics 3.0 · Estudo de design

[Abrir o estudo no navegador](http://127.0.0.1:4196/design-lab/). Se o endereço estiver fechado, abre [Abrir.cmd](../../design-lab/Abrir.cmd) na pasta `design-lab` do projeto. Mantém a janela que arrancou o servidor aberta enquanto exploras. Também podes executar `node design-lab/serve.mjs` na pasta do projeto.

Escolhe uma proposta. Usa o seletor **Proposta** para comparar o mesmo ecrã, período, modo e registo. O tema inicial de A é escuro. Em **Preferências**, fixa Claro ou Escuro para comparar as três com a mesma luz. O estudo já inclui um histórico sintético e abre diretamente no painel.

| Proposta | Abrir | Capturas |
|---|---|---|
| A · Automotive Premium | [Protótipo A](http://127.0.0.1:4196/design-lab/#a/overview) | [Desktop escuro](../../design-lab/evidence/a-desktop.jpg) · [Mobile](../../design-lab/evidence/a-mobile.jpg) · [Tema claro](../../design-lab/evidence/a-alternate-theme.jpg) |
| B · Personal Intelligence | [Protótipo B](http://127.0.0.1:4196/design-lab/#b/overview) | [Desktop claro](../../design-lab/evidence/b-desktop.jpg) · [Mobile](../../design-lab/evidence/b-mobile.jpg) · [Tema escuro](../../design-lab/evidence/b-alternate-theme.jpg) |
| C · Professional Analytics | [Protótipo C](http://127.0.0.1:4196/design-lab/#c/overview) | [Desktop claro](../../design-lab/evidence/c-desktop.jpg) · [Mobile](../../design-lab/evidence/c-mobile.jpg) · [Tema escuro](../../design-lab/evidence/c-alternate-theme.jpg) |

1. Na **Visão geral**, alterna entre 7, 30 e 90 dias e compara como cada proposta prioriza o carro, uma observação ou os números do período.
2. Em **Viagens**, abre a de Vale do Pinhal. Seleciona **Percurso** e percorre o gráfico com o rato ou com as setas. Experimenta também a terceira viagem, sem GPS. [Percurso e gráfico](../../design-lab/evidence/b-journey-route.jpg)
3. Em **Carregamentos**, filtra por AC ou DC. Abre a **Curva pessoal**, simula 11 kW e compara duas sessões. [Comparação de sessões](../../design-lab/evidence/c-charge-compare.jpg)
4. Em **Bateria**, abre a evidência da capacidade, consulta as condições observadas e altera a reserva no simulador de autonomia. Alterna entre **Simples** e **Avançado**. [Exposição e ciclos](../../design-lab/evidence/b-battery-exposure.jpg)

## Documentação

- [Fluxo de energia e história do mês](http://127.0.0.1:4196/design-lab/owner-experiments.html) no servidor local do estudo. Ambos os protótipos usam dados sintéticos e estão separados da aplicação.
- [Auditoria técnica e baseline](AUDIT_TECHNICAL.md) · [Auditoria visual e capturas](AUDIT_VISUAL.md)
- [Inventário funcional](FUNCTIONAL_INVENTORY.md) · [Matriz de preservação](FEATURE_PRESERVATION_MATRIX.md)
- [Arquitetura da informação](INFORMATION_ARCHITECTURE.md) · [Direções e referências](DESIGN_CONCEPTS.md)
- [Comparação e recomendação](PROTOTYPE_COMPARISON.md) · [Plano de implementação](IMPLEMENTATION_PLAN.md) · [Progresso e validação](PROGRESS.md)
