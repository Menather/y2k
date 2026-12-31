import { canBuy, canBuyScript, nextScript, nextUpgrade, type GameState } from "../../game";

/** Le joueur peut-il acheter tout de suite le prochain script ou la prochaine amélioration ? */
export const affordable = (game: GameState): boolean => {
  const script = nextScript(game);
  const upgrade = nextUpgrade(game);
  return (script !== undefined && canBuyScript(game, script)) || (upgrade !== undefined && canBuy(game, upgrade));
};
