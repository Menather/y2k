import { test } from "vitest";
import { PLAYERS } from "./autoplayer";
import { playEveryDisk, TIMEOUT_MS } from "./disks";

test(`joueur ${PLAYERS[0].name} : chaque disque se finit, avec presque tous ses achats`, () => playEveryDisk(PLAYERS[0], "a"), TIMEOUT_MS);
