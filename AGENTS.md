# Instruções para trabalhar no XPENG Analytics

- Para alterações à interface, consultar [Design System](docs/DESIGN_SYSTEM.md), [Arquitetura de experiência](docs/UX_ARCHITECTURE.md) e [Matriz de preservação](docs/design/FEATURE_PRESERVATION_MATRIX.md).
- Usar os tokens de tema e as primitivas partilhadas. Manter design e estado coerentes entre Simples e Avançado. Adicionar estilos de página quando a composição o justifica.
- Uma métrica inclui unidade, período e fonte quando aplicável. Identificar estimativas e disponibilidade. Identificar a última leitura importada com a sua data. Usar cor com texto, padrão ou forma.
- Preservar localização lógica e funcionamento de filtros, seleção de registos, gráficos, atalhos, pesquisa, tutorial e exportações. Atualizar a matriz quando mudar o acesso a uma funcionalidade.
- Preservar processamento local, formato do histórico, Workers, integrações e permissões existentes. Usar dados sintéticos em testes públicos, screenshots, documentação e qualquer artefacto versionado. Ficheiros pessoais permanecem fora do repositório, para testes locais autorizados.
- Validar ambos os idiomas, temas e unidades quando a mudança os afeta. Inspecionar a interface real, incluindo teclado, ecrãs estreitos, estados incompletos e diálogos. Registar resultados e limites da validação.
