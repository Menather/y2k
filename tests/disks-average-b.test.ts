import { test } from "vitest";
import { PLAYERS } from "./autoplayer";
import { playEveryDisk, TIMEOUT_MS } from "./disks";

test(`joueur ${PLAYERS[1].name} : chaque disque se finit, avec presque tous ses achats`, () => playEveryDisk(PLAYERS[1], "b"), TIMEOUT_MS);
