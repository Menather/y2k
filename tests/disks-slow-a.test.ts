import { test } from "vitest";
import { PLAYERS } from "./autoplayer";
import { playEveryDisk, TIMEOUT_MS } from "./disks";

test(`joueur ${PLAYERS[2].name} : chaque disque se finit, avec presque tous ses achats`, () => playEveryDisk(PLAYERS[2], "a"), TIMEOUT_MS);
