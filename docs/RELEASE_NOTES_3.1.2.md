# XPENG Analytics 3.1.2

- Select a charging location and price. A blank tariff name defaults to the location. Edit an existing tariff without duplicating it or losing its assigned charging sessions. Edits also affect earlier sessions using that tariff.
- Tariffs and manual charging costs accept decimal commas and points. Invalid entries show a message and preserve the saved price. A confirmation appears when the open history reflects the change.
- Explicit session tariffs take priority. Automatic selection prefers the active tariff for the location, then its most recently added tariff, then the active fallback. Free and manual costs retain priority.
- Google Drive settings, OAuth, permissions and the history format are unchanged.

## Português

Em **O meu carro → Tarifários de eletricidade**, escolhe o local e indica o preço. Se deixares o nome em branco, a aplicação usa o local. **Editar tarifário** mantém as associações às sessões e recalcula também os carregamentos anteriores que usam esse tarifário.

Os preços e custos manuais aceitam vírgula ou ponto. A aplicação avisa quando o valor é inválido e confirma a gravação no histórico aberto. Exporta uma nova cópia para atualizar um ficheiro descarregado.

Uma tarifa atribuída à sessão prevalece sobre a seleção automática. Para cada local, a aplicação usa o tarifário ativo desse local ou o último adicionado para esse local. Se não existir nenhum, aplica o tarifário ativo. Os custos manuais e os carregamentos gratuitos mantêm a prioridade.
