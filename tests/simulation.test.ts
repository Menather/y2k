import { expect, test } from "vitest";
import { balance } from "../src/game";
import { minutes, play, PLAYERS, spread } from "./autoplayer";

const RUNS = 1000;

const results = PLAYERS.map((player) => ({
  player,
  games: Array.from({ length: RUNS }, (_, seed) => play(seed, player)),
}));

test("le joueur automatique finit les 50 fichiers et peut presque toujours tout acheter", () => {
  for (const { player, games } of results) {
    console.log(
      [
        `Joueur ${player.name}, ${RUNS} parties : ${spread(games.map((game) => game.playedMs), minutes)} min,`,
        `${spread(games.map((game) => game.earned))} $ gagnés, ${spread(games.map((game) => game.right))} bonnes réponses`,
        ...balance.upgrades.map(({ id, cost }) => {
          const bought = games.flatMap((game) => game.purchases[id] ?? []);
          const share = ((100 * bought.length) / games.length).toFixed(1);
          return `  ${id} (${cost} $) : fichier ${spread(bought.map((p) => p.file))}, ${spread(bought.map((p) => p.ms), minutes)} min, acheté dans ${share} % des parties`;
        }),
      ].join("\n"),
    );
    for (const game of games) expect(game).toMatchObject({ processed: 50, remaining: 999_950 });
    for (const { id } of balance.upgrades) {
      expect(games.filter((game) => game.purchases[id]).length / RUNS).toBeGreaterThan(0.95);
    }
  }
});

test("rejouer la même graine donne exactement la même partie", () => {
  expect(play(1999, PLAYERS[1])).toEqual(play(1999, PLAYERS[1]));
});
