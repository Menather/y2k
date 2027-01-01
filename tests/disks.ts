// Les fichiers disks-*.test.ts s'en servent : deux par joueur, chacun trois parties, pour que tout se joue en même temps.
import { expect } from "vitest";
import { balance } from "../src/game";
import { minutes, play, playDisk, PLAYERS, spread, type DiskPlay, type Player } from "./autoplayer";

/** Les parties de chaque moitié, par leur graine. */
const HALVES = { a: [0, 1, 2], b: [3, 4, 5] };
const DISKS = [
  { name: "D:", processed: 1000, remaining: 998_950 },
  { name: "E:", processed: 2500, remaining: 996_450 },
  { name: "F:", processed: 5000, remaining: 991_450 },
  { name: "G:", processed: 10_000, remaining: 981_450 },
  // Les six dernières améliorations de File Inspector occupent les joueurs rapides : les autres n'y arrivent pas toujours.
  { name: "H:", processed: 20_000, remaining: 961_450, extras: 6 },
  { name: "I:", processed: 40_000, remaining: 921_450, extras: 6 },
  // Sur J:, un joueur lent laisse aussi les trois dernières améliorations de scripts.
  { name: "J:", processed: 75_000, remaining: 846_450, extras: 9 },
  { name: "K:", processed: 125_000, remaining: 721_450, extras: 9 },
  { name: "L:", processed: 225_000, remaining: 496_450, extras: 9 },
  { name: "M:", processed: 496_400, remaining: 50, extras: 9 },
];
const shop: { id: keyof DiskPlay["bought"]; cost: number; disk?: number }[] = [...balance.interns.list, ...balance.interns.list.flatMap(({ disk, upgrades }) => upgrades.map((upgrade) => ({ disk, ...upgrade }))), ...balance.autoexec.scripts, ...balance.manualUpgrades, ...balance.autoexec.upgrades];

export const TIMEOUT_MS = 240_000;

const moments = ({ bought }: DiskPlay): number[] => Object.values(bought).sort((a, b) => a - b);
/** Plus long moment entre deux achats, début du disque compris. */
const longestGap = (game: DiskPlay): number => Math.max(...moments(game).map((at, index, all) => at - (all[index - 1] ?? 0)));

/** Chaque disque se finit, avec presque tous ses achats. */
export function playEveryDisk(player: Player, half: keyof typeof HALVES): void {
  let ends = HALVES[half].map((seed) => play(seed, player).end);
  for (const [index, { name, processed, remaining, extras = 0 }] of DISKS.entries()) {
    // Une partie sur deux économise pour le script avant toute amélioration.
    const games = ends.map((end) => playDisk(end, player, { scriptsFirst: end.seed % 2 === 1 }));
    ends = games.map(({ end }) => end);
    const offers = shop.filter(({ cost, disk = 1 }) => cost > 0 && disk === index + 1);
    const bought = offers.map(({ id, cost }) => {
      const times = games.flatMap((game) => game.bought[id] ?? []);
      return `  ${id} (${cost} $) : ${times.length ? spread(times, minutes) : "jamais"} min, ${times.length} parties sur ${games.length}`;
    });
    console.log(
      [
        `Disque ${name}, joueur ${player.name} : ${spread(games.map((game) => game.playedMs), minutes)} min,`,
        `  ${spread(games.map((game) => game.byHand))} fichiers à la main, ${spread(games.map((game) => game.launches))} lancements, ${spread(games.map((game) => game.orders))} dossiers confiés,`,
        `  ${spread(games.map((game) => game.earned))} $ gagnés, ${spread(games.map((game) => game.fees))} $ de taxe, ${spread(games.map((game) => game.moneyLeft))} $ restants,`,
        `  achats ${spread(games.map(({ bought }) => Object.keys(bought).length))} sur ${offers.length}, le dernier ${spread(games.map((game) => game.playedMs - Math.max(...moments(game))), minutes)} min avant la fin, plus long creux avant ${spread(games.map(longestGap), minutes)} min,`,
        `  plus longue attente ${spread(games.map((game) => game.longestWaitMs / 1000))} s`,
        ...bought,
      ].join("\n"),
    );
    for (const game of games) {
      expect(game).toMatchObject({ processed, remaining });
      expect(offers.filter(({ id }) => game.bought[id] === undefined).length).toBeLessThanOrEqual(1 + extras);
    }
  }
}

/** Les disques se finissent aussi sans aucune amélioration. Le dernier y demanderait des mois de jeu, et six minutes de calcul : il a les mêmes règles que L:. */
export function playWithoutUpgrades(): void {
  let { end } = play(3, PLAYERS[1]);
  for (const { name, processed } of DISKS.slice(0, -1)) {
    const game = playDisk(end, PLAYERS[1], { withUpgrades: false });
    console.log(`Disque ${name} sans amélioration : ${minutes(game.playedMs)} min`);
    expect(game.processed).toBe(processed);
    end = game.end;
  }
}
