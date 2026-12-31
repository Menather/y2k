import { test } from "vitest";
import { playWithoutUpgrades, TIMEOUT_MS } from "./disks";

test("les disques se finissent aussi sans aucune amélioration", playWithoutUpgrades, TIMEOUT_MS);
