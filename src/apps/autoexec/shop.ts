import { balance, canBuy, canBuyScript, type GameState } from "../../game";

/** Combien de scripts et d'améliorations d'AutoExec 2000 le joueur peut acheter tout de suite. */
export const affordable = (game: GameState): number =>
  balance.autoexec.scripts.filter(({ id }) => canBuyScript(game, id)).length +
  balance.autoexec.upgrades.filter(({ id }) => canBuy(game, id)).length;
