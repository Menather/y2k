import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  analysisMs, advance, advanceAway, answerGuide, balance, buy, buyScript, canBuy, canBuyScript, canChoose, canRun, crashedLeft, currentFile, currentMail, decide, feeOn, fileAt, foldersOf,
  guideStep, heldByGuide, loadGame, newGame, nextScript, nextManual, nextUpgrade, nextFile, openFile, openFolder, placeBlock, progressOf, runScript, saveGame, saveScript, skipGuide, startNextDisk, stopScript, stopSearch,
  summary, targetsLeft, type AutoUpgradeId, type GameState, type ScriptId,
} from "../src/game";
import { canGive, canHire, canOrder, canTrain, giveOrder, giveOrders, filesUnder, hire, isBusy, isDone, nextTraining, orderProgress, ownRuns, runScripts, stopOrder, suggestFolder, train, workIn } from "../src/game";
import { internsOn, scriptMs } from "../src/game";
import { holesOf } from "../src/game/autoexec";
import { doneOf, everythingDone, nothingDoneOn } from "../src/game/folders";
import { startSearches } from "../src/game/interns";
import { idsOf } from "./done";
import { REFUSED_KEY, SAVE_KEY } from "../src/game/save";
import { play, PLAYERS } from "./autoplayer";

const stored = new Map<string, string>();
beforeEach(() => {
  stored.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  balance.disks[0].crashShare = 0;
});
// Sans plantage, sauf dans le test qui en parle.
const crashShares = balance.disks.map(({ crashShare }) => crashShare);
balance.disks[0].crashShare = 0;

const LOGS = "D:\\IT\\LOGS";
const first = balance.demoFiles + 1;
const firstDay = play(1999, PLAYERS[1]).end;
const monday = startNextDisk(firstDay);
const free = skipGuide(monday);
const rich: GameState = { ...free, money: 5000 };
/** Achète les scripts dans l'ordre, jusqu'à celui-ci. */
const buyUpTo = (state: GameState, id: ScriptId): GameState =>
  state.scripts[id] ? state : buyUpTo(buyScript(state, nextScript(state)!), id);

/** Même chose pour les améliorations. */
const upgradeUpTo = (state: GameState, id: AutoUpgradeId): GameState =>
  state.upgrades.includes(id) ? state : upgradeUpTo(buy(state, nextUpgrade(state)!), id);

/** Pose les blocs donnés, 0 étant le bon, et enregistre. */
const fill = (state: GameState, id: ScriptId, ...blocks: number[]): GameState =>
  saveScript(blocks.reduce((current, block, hole) => placeBlock(current, id, hole, block), state), id);
/** Assez longtemps pour finir n'importe quel lancement. */
const finish = (state: GameState): GameState => advance(state, 10_000_000);

test("le lundi, l'argent repart de zéro, les achats restent et le premier script est offert", () => {
  expect(startNextDisk(newGame(1))).toEqual(newGame(1));
  expect(monday).toMatchObject({ disk: 1, phase: "waiting", money: 0, processed: 50, done: nothingDoneOn(1), folder: LOGS, upgrades: firstDay.upgrades });
  expect(Object.keys(monday.scripts)).toEqual(["txt"]);
  expect(startNextDisk(monday)).toBe(monday);
  expect(currentMail(monday)).toBe("monday");
  // Le tutoriel ne connaît pas les achats du deuxième.
  expect(canBuy({ ...newGame(1), money: 9999 }, "turbo")).toBe(false);
  expect(canBuyScript({ ...newGame(1), money: 9999 }, "doc")).toBe(false);
  expect(openFile(free, 3)).toBe(free);
});

test("un script réparé traite ses fichiers, paie, et l'entreprise prend sa taxe", () => {
  const ready = fill(free, "txt", 0);
  const count = targetsLeft(ready, "txt", LOGS);
  expect(count).toBeGreaterThan(2);
  const running = runScript(ready, "txt", LOGS);
  expect(progressOf(running, running.runs[0])).toEqual({ visited: 0, files: 0, total: count, leftMs: count * balance.autoexec.fileMs.TXT });
  expect(advance(running, balance.autoexec.fileMs.TXT - 1).done.count).toBe(0);
  expect(advance(running, balance.autoexec.fileMs.TXT).done.count).toBe(1);
  const done = finish(running);
  const earned = idsOf(done.done).reduce((sum, id) => sum + fileAt(1999, id).reward, 0);
  expect(done).toMatchObject({ runs: [], processed: 50 + count, earned, fees: feeOn(earned), money: earned - feeOn(earned) });
  for (const id of idsOf(done.done)) expect(fileAt(1999, id)).toMatchObject({ extension: "TXT", problem: "damaged", path: LOGS });
  expect(done.log.at(-1)).toEqual({ kind: "finished", script: "txt", files: count, earned, fee: feeOn(earned) });
  expect(summary(done)).toMatchObject({ byHand: 0, processed: count });
  // Le script marche : le relancer ici ne trouve rien, et ne le met pas en cause.
  const again = runScript(done, "txt", LOGS);
  expect(again.log.at(-1)).toEqual({ kind: "nothing", script: "txt" });
  expect(again.scripts).toEqual(done.scripts);
  expect(placeBlock(done, "txt", 0, 1)).toBe(done);
});

test("un bloc faux ne traite rien et devient gris, les blocs justes restent", () => {
  const state = fill(buyUpTo(rich, "duplicates"), "duplicates", 0, 2, 1);
  const failed = finish(runScript(state, "duplicates", LOGS));
  expect(failed).toMatchObject({ done: nothingDoneOn(1), money: state.money, fees: 0, runs: [] });
  expect(failed.log.at(-1)).toEqual({ kind: "error", script: "duplicates" });
  expect(failed.scripts.duplicates).toEqual({ blocks: [0, null, null], refused: [[], [2], [1]], saved: false, files: 0 });
  expect(placeBlock(failed, "duplicates", 1, 2)).toBe(failed);
  expect(canRun(failed, "duplicates", LOGS)).toBe(false);
  // Au troisième lancement au plus tard, il ne reste que les bons blocs.
  const second = finish(runScript(fill(placeBlock(failed, "duplicates", 1, 1), "duplicates"), "duplicates", LOGS));
  expect(second.scripts.duplicates!.saved).toBe(false);
  const third = finish(runScript(saveScript(placeBlock(placeBlock(failed, "duplicates", 1, 0), "duplicates", 2, 0), "duplicates"), "duplicates", LOGS));
  expect(third.scripts.duplicates!.files).toBeGreaterThan(0);
});

test("arrêter un script faux ne grise rien ; arrêter un bon script garde ce qui est traité", () => {
  const wrong = advance(runScript(fill(free, "txt", 1), "txt", LOGS), 5000);
  const stopped = stopScript(wrong, "txt");
  expect(stopped).toMatchObject({ runs: [], scripts: { txt: { blocks: [1], refused: [[]], saved: true } } });
  const right = stopScript(advance(runScript(fill(free, "txt", 0), "txt", LOGS), 5000), "txt");
  expect(right.done.count).toBe(2);
  expect(right.log.at(-1)).toMatchObject({ kind: "stopped", files: 2 });
});

test("pendant qu'il tourne, un script ne change pas, et saute le fichier que le joueur a ouvert", () => {
  const running = runScript(fill(free, "txt", 0), "txt", LOGS);
  expect(placeBlock(running, "txt", 0, 1)).toBe(running);
  const taken = running.runs[0].fileId;
  const both = finish(openFile(running, taken));
  expect(idsOf(both.done)).not.toContain(taken);
  expect(both).toMatchObject({ phase: "deciding", fileId: taken, runs: [] });
  const last = decide(both, currentFile(both)!.correctAction);
  expect(idsOf(last.done)).toHaveLength(last.done.count);
  expect(summary(last)).toMatchObject({ byHand: 1, right: 1 });
});

test("les achats d'AutoExec 2000 changent la vitesse, la portée et le nombre de scripts", () => {
  let state = fill(rich, "txt", 0);
  expect(canChoose(state, "D:\\IT")).toBe(false);
  // Les améliorations se vendent dans l'ordre.
  expect(nextUpgrade(state)).toBe("turbo");
  expect(canBuy(state, "fastTxt")).toBe(false);
  const speedOf = (current: GameState) => runScript(current, "txt", LOGS).runs[0].leftMs;
  expect(speedOf(upgradeUpTo(state, "turbo"))).toBe(1600);
  expect(speedOf(upgradeUpTo(state, "fastTxt"))).toBe(1067);
  // Chaque type a sa durée, et un achat en cours de fichier garde l'avancement.
  const doc = runScript(fill(buyScript(state, "doc"), "doc", 0, 0), "doc", "D:\\HR\\COMPLAINTS");
  expect(doc.runs[0].leftMs).toBe(3500);
  expect(buy(advance(doc, 1750), "turbo").runs[0].leftMs).toBe(1400);
  expect(upgradeUpTo(doc, "fastTxt").runs[0].leftMs).toBe(2800);
  // À la main aussi, l'analyse accélère.
  expect(analysisMs(buy(state, "glasses"))).toBe(Math.round(analysisMs(state) / 1.5));
  // Ces achats sont dans File Inspector, un par un aussi, et n'attendent pas ceux des scripts.
  expect(nextManual(state)).toBe("glasses");
  expect(canBuy(state, "lamp")).toBe(false);
  state = upgradeUpTo(state, "subfolders");
  expect(canChoose(state, "D:\\IT")).toBe(true);
  expect(canChoose(state, "D:")).toBe(false);
  expect(canChoose(state, "C:\\RECEPTION")).toBe(false);
  expect(targetsLeft(state, "txt", "D:\\IT")).toBeGreaterThan(targetsLeft(state, "txt", LOGS));

  state = finish(runScript(state, "txt", LOGS));
  const one = runScript(state, "txt", "D:\\HR");
  expect(canRun(one, "txt", "D:\\IT")).toBe(false);
  const licensed = upgradeUpTo(one, "secondScript");
  expect(canRun(licensed, "txt", "D:\\HR\\CONTRACTS")).toBe(false);
  const two = runScript(licensed, "txt", "D:\\IT");
  expect(two.runs).toHaveLength(2);
  // D'un coup ou par petits pas, deux scripts avancent pareil.
  const big = advance(two, 30_000);
  let small = two;
  for (let step = 0; step < 300; step++) small = advance(small, 100);
  expect(small.done).toEqual(big.done);
  expect(small).toMatchObject({ money: big.money, fees: big.fees, runs: big.runs });
});

test("le premier script se répare avec le responsable, qui explique la taxe et s'en va", () => {
  const steps: string[] = [];
  let state = monday;
  const note = () => steps.push(guideStep(state)!.id);
  for (let i = 0; i < 3; i++) {
    note();
    expect(heldByGuide(state, first)).toBe(true);
    state = answerGuide(state);
  }
  note();
  state = placeBlock(state, "txt", 0, 1);
  note();
  state = saveScript(state, "txt");
  note();
  // Lancer sans répondre passe aussi à la suite.
  expect(guideStep(runScript(state, "txt", LOGS))).toEqual({ id: "running" });
  state = answerGuide(state);
  note();
  state = runScript(state, "txt", LOGS);
  note();
  state = finish(state);
  note();
  state = finish(runScript(fill(state, "txt", 0), "txt", LOGS));
  for (let i = 0; i < 3; i++) {
    note();
    expect(heldByGuide(state, first)).toBe(false);
    state = answerGuide(state);
  }
  expect(steps).toEqual(["monday", "drive", "autoexec", "hole", "save", "folder", "run", "running", "wrongBlock", "works", "fee", "farewell"]);
  expect(guideStep(state)).toBeNull();
});

test("les six scripts laissent à la main les documents avec une année sur deux chiffres", () => {
  let state = upgradeUpTo(rich, "subfolders");
  for (const { id } of balance.autoexec.scripts) {
    state = fill(buyScript(state, id), id, 0, 0, 0);
    for (const { path, depth } of foldersOf(1)) if (depth === 1) state = finish(runScript(state, id, path));
  }
  const left = foldersOf(1).flatMap(({ files }) => files).filter((id) => !isDone(state.done, id));
  expect(left.length).toBeGreaterThan(20);
  expect(left.length).toBeLessThan(70);
  for (const id of left) expect(fileAt(1999, id)).toMatchObject({ extension: "DOC", problem: "twoDigitYear" });
  for (const id of left) {
    state = advance(openFile(state, id), 5000);
    state = decide(state, currentFile(state)!.correctAction);
  }
  expect(state).toMatchObject({ phase: "finished", runs: [], fileId: null, guide: null });
  expect(currentMail(state)).toBe("delighted");
  expect(summary(state)).toMatchObject({ processed: 1000, byHand: left.length, remaining: 998_950 });
  expect(saveGame(state)).toBe(true);
  expect(loadGame()).toEqual(state);
});

test("la partie reprend au milieu d'un lancement, et une démo finie en 0.8.0 continue sur le premier disque", () => {
  const running = advance(runScript(fill(free, "txt", 0), "txt", LOGS), 5000);
  const opened = openFile(running, first + 40);
  const failed = finish(runScript(fill(buyScript(rich, "doc"), "doc", 1, 0), "doc", "D:\\HR\\CONTRACTS"));
  for (const state of [monday, running, opened, failed]) {
    saveGame(state);
    expect(loadGame()).toEqual(state);
  }
  for (const change of [
    { scripts: {} }, { runs: [{ ...running.runs[0], folder: "Z:" }] }, { runs: [{ ...running.runs[0], fileId: 3 }] }, { processed: 50 },
    { scripts: { txt: { ...running.scripts.txt, refused: [[0]] } } }, { scripts: { spam: running.scripts.txt } }, { guide: "welcome" }, { folder: "C:" },
  ]) {
    stored.set(SAVE_KEY, JSON.stringify({ version: 7, state: { ...running, ...change } }));
    expect(loadGame(), JSON.stringify(change)).toMatchObject({ disk: 0, processed: 0 });
  }
  const { disk: _, earned: _1, fees: _2, byScripts: _6, crashed: _7, scripts: _3, runs: _4, log: _5, ...old } = firstDay;
  stored.set(SAVE_KEY, JSON.stringify({ version: 3, state: { ...old, done: idsOf(firstDay.done) } }));
  expect(loadGame()).toEqual(firstDay);
  expect(startNextDisk(loadGame()).disk).toBe(1);
});

test("un script qui plante laisse le fichier au joueur, sans rien perdre, et continue", () => {
  for (const share of crashShares) expect(share).toBeGreaterThan(0);
  balance.disks[0].crashShare = 0.5;
  const ready = fill(free, "txt", 0);
  const count = targetsLeft(ready, "txt", LOGS);
  const done = finish(runScript(ready, "txt", LOGS));
  expect(done.crashed.length).toBeGreaterThan(0);
  expect(done.done.count).toBeGreaterThan(0);
  expect(done.done.count + done.crashed.length).toBe(count);
  expect(done.earned).toBe(idsOf(done.done).reduce((sum, id) => sum + fileAt(1999, id).reward, 0));
  expect(done.log.filter(({ kind }) => kind === "crashed")).toHaveLength(done.crashed.length);
  expect(crashedLeft(done)).toEqual(done.crashed);
  // Relancer ne le reprend pas : il faut le traiter à la main, et il paie comme les autres.
  expect(targetsLeft(done, "txt", LOGS)).toBe(0);
  const [id] = done.crashed;
  const open = advance(openFile(done, id), 5000);
  const byHand = decide(open, currentFile(open)!.correctAction);
  expect(byHand.money).toBe(done.money + fileAt(1999, id).reward);
  expect(crashedLeft(byHand)).toEqual(done.crashed.slice(1));
  expect(nextFile({ ...byHand, fileId: null })).toBe(done.crashed[1]);
  expect(finish(runScript(ready, "txt", LOGS)).crashed).toEqual(done.crashed);
  saveGame(byHand);
  expect(loadGame()).toEqual(byHand);
});

test("dans un autre onglet, seuls les scripts continuent", () => {
  const running = openFile(runScript(fill(free, "txt", 0), "txt", LOGS), first + 40);
  const away = advanceAway(running, 5000);
  expect(away.done.count).toBe(2);
  expect(away).toMatchObject({ phase: "analyzing", analysisLeftMs: running.analysisLeftMs, playedMs: running.playedMs });
});

test("après D:, le joueur garde tout, et le script des ZIP les valide ou les corrige", () => {
  const scripts = balance.autoexec.scripts.filter(({ disk }) => disk === undefined);
  const owned = scripts.reduce((state, { id }) => buyUpTo(state, id), rich);
  // Sur D:, rien de ce qui attend le disque E: n'est en vente.
  const ready = upgradeUpTo({ ...owned, money: 99_999 }, "cpu2");
  expect(nextScript(ready)).toBeUndefined();
  expect(nextUpgrade(ready)).toBeUndefined();
  const done = doneOf(1, foldersOf(1).flatMap(({ files }) => files));
  const finished: GameState = { ...ready, phase: "finished", done, processed: 1050, byScripts: 1000, folder: "D:", crashed: [60], money: 900 };
  saveGame(finished);
  const start = startNextDisk(loadGame());
  expect(start).toMatchObject({
    disk: 2, phase: "waiting", processed: 1050, done: nothingDoneOn(2), crashed: [], byScripts: 0, folder: "E:\\ARCHIVES\\1994",
    money: 900, scripts: ready.scripts, upgrades: ready.upgrades, guide: "delivery",
  });
  expect(currentMail(start)).toBe("archives");
  expect(guideStep(answerGuide(start))).toEqual({ id: "zip" });
  expect(answerGuide(answerGuide(start)).guide).toBeNull();
  expect(openFile(start, 1060)).toMatchObject({ fileId: 1060, guide: null });
  for (const state of [start, openFile(start, 1060)]) {
    saveGame(state);
    expect(loadGame()).toEqual(state);
  }

  balance.disks[1].crashShare = 0;
  expect(nextScript(start)).toBe("zip");
  const bought = upgradeUpTo(buyScript({ ...skipGuide(start), money: 99_999 }, "zip"), "cpu3");
  expect(nextUpgrade(bought)).toBeUndefined();
  const running = runScript(fill(bought, "zip", 0, 0, 0), "zip", "E:\\ARCHIVES");
  const end = finish(running);
  expect(end.done.count).toBeGreaterThan(50);
  const files = idsOf(end.done).map((id) => fileAt(1999, id));
  expect(new Set(files.map(({ extension }) => extension))).toEqual(new Set(["ZIP"]));
  expect(new Set(files.map(({ correctAction }) => correctAction))).toEqual(new Set(["validate", "correct"]));
  saveGame(end);
  expect(loadGame()).toEqual(end);
  balance.disks[1].crashShare = crashShares[1];
});

test("après E:, le script des EXE valide, corrige ou supprime", () => {
  const before = balance.autoexec.scripts.filter(({ disk = 1 }) => disk < 3);
  const start = startNextDisk(startNextDisk({ ...rich, phase: "finished" }));
  expect(start.disk).toBe(2);
  const owned = upgradeUpTo({ ...before.reduce((state, { id }) => buyUpTo(state, id), skipGuide(start)), money: 99_999 }, "cpu3");
  // Sur E:, rien de ce qui attend le disque F: n'est en vente.
  expect(nextScript(owned)).toBeUndefined();
  expect(nextUpgrade(owned)).toBeUndefined();
  const done = doneOf(2, foldersOf(2).flatMap(({ files }) => files));
  const finished: GameState = { ...owned, phase: "finished", done, processed: 3550, byScripts: 2500, folder: "E:", crashed: [], money: 300 };
  saveGame(finished);
  const monday = startNextDisk(loadGame());
  expect(monday).toMatchObject({ disk: 3, processed: 3550, done: nothingDoneOn(3), money: 300, scripts: owned.scripts, upgrades: owned.upgrades, guide: "shipment", folder: "F:\\SOFTWARE\\INSTALLERS" });
  expect(currentMail(monday)).toBe("programs");
  expect(guideStep(answerGuide(monday))).toEqual({ id: "exe" });
  expect(answerGuide(answerGuide(monday)).guide).toBeNull();
  saveGame(monday);
  expect(loadGame()).toEqual(monday);

  balance.disks[2].crashShare = 0;
  expect(nextScript(monday)).toBe("exe");
  const bought = upgradeUpTo(buyScript({ ...skipGuide(monday), money: 99_999 }, "exe"), "cpu4");
  expect(nextUpgrade(bought)).toBeUndefined();
  const end = finish(runScript(fill(bought, "exe", 0, 0, 0), "exe", "F:\\DOWNLOADS"));
  const files = idsOf(end.done).map((id) => fileAt(1999, id));
  expect(files.length).toBeGreaterThan(100);
  expect(new Set(files.map(({ extension }) => extension))).toEqual(new Set(["EXE"]));
  expect(new Set(files.map(({ problem }) => problem))).toEqual(new Set(["none", "expired", "untrusted"]));
  saveGame(end);
  expect(loadGame()).toEqual(end);
  balance.disks[2].crashShare = crashShares[2];
});

test("après F:, le script des DLL valide ou corrige, et cinq scripts tournent ensemble", () => {
  const before = <T extends { disk?: number }>(list: T[]) => list.filter(({ disk = 1 }) => disk < 4);
  const done = doneOf(3, foldersOf(3).flatMap(({ files }) => files));
  const repaired = { saved: true, files: 1 };
  const finished: GameState = {
    ...rich, disk: 3, phase: "finished", done, processed: 8550, byScripts: 5000, folder: "F:", money: 300, crashed: [], guide: null,
    upgrades: ["ram", "inspector", "mouse", ...before(balance.manualUpgrades).map(({ id }) => id), ...before(balance.autoexec.upgrades).map(({ id }) => id)],
    scripts: Object.fromEntries(before(balance.autoexec.scripts).map(({ id }) => {
      const holes = Array.from({ length: holesOf(id) });
      return [id, { ...repaired, blocks: holes.map(() => 0), refused: holes.map(() => []) }];
    })),
  };
  saveGame(finished);
  const start = startNextDisk(loadGame());
  expect(start).toMatchObject({ disk: 4, processed: 8550, done: nothingDoneOn(4), money: 300, scripts: finished.scripts, upgrades: finished.upgrades, guide: "handover", folder: "G:\\SYSTEM\\LIBRARIES" });
  expect(currentMail(start)).toBe("libraries");
  expect(guideStep(answerGuide(start))).toEqual({ id: "dll" });
  expect(answerGuide(answerGuide(start)).guide).toBeNull();
  saveGame(start);
  expect(loadGame()).toEqual(start);

  // Dans File Inspector, une bonne décision paie de plus en plus. Une mauvaise, toujours 1 $.
  const analyzed = advance(openFile({ ...skipGuide(start), money: 99_999 }), 99_999);
  const file = currentFile(analyzed)!;
  const [first, second] = [buy(analyzed, "overtime"), buy(buy(analyzed, "overtime"), "gloves")];
  expect(decide(analyzed, file.correctAction).lastDecision!.reward).toBe(file.reward);
  expect(decide(first, file.correctAction).lastDecision!.reward).toBe(file.reward * 2);
  expect(decide(second, file.correctAction).money).toBe(second.money + file.reward * 4);
  expect(decide(second, file.correctAction === "delete" ? "validate" : "delete").lastDecision!.reward).toBe(1);
  expect(nextManual(second)).toBe("apron");
  expect(nextManual(start)).toBe("overtime");

  balance.disks[3].crashShare = 0;
  expect(nextScript(start)).toBe("dll");
  const bought = upgradeUpTo(buyScript({ ...skipGuide(start), money: 99_999 }, "dll"), "cpu5");
  expect(nextUpgrade(bought)).toBeUndefined();
  const end = finish(runScript(fill(bought, "dll", 0, 0, 0), "dll", "G:\\SYSTEM"));
  const files = idsOf(end.done).map((id) => fileAt(1999, id));
  expect(files.length).toBeGreaterThan(100);
  expect(new Set(files.map(({ extension }) => extension))).toEqual(new Set(["DLL"]));
  expect(new Set(files.map(({ problem }) => problem))).toEqual(new Set(["none", "dependency"]));
  const folders = ["CLIENTS", "INSURANCE", "FACTORY", "PRINTING", "ENERGY", "MUSEUM"].map((name) => `G:\\${name}`);
  const running = folders.reduce((state, folder) => runScript(state, "dll", folder), end);
  expect(running.runs).toHaveLength(5);
  saveGame(running);
  expect(loadGame()).toEqual(running);
  balance.disks[3].crashShare = crashShares[3];
});

test("après G:, le script des DAT supprime les vides, renomme et valide, mais laisse les inconnus au joueur", () => {
  const before = <T extends { disk?: number }>(list: T[]) => list.filter(({ disk = 1 }) => disk < 5);
  const finished: GameState = {
    ...rich, disk: 4, phase: "finished", done: doneOf(4, foldersOf(4).flatMap(({ files }) => files)), processed: 18_550, byScripts: 10_000, folder: "G:", money: 300, crashed: [], guide: null,
    upgrades: ["ram", "inspector", "mouse", ...before(balance.manualUpgrades).map(({ id }) => id), ...before(balance.autoexec.upgrades).map(({ id }) => id)],
    scripts: Object.fromEntries(before(balance.autoexec.scripts).map(({ id }) => {
      const holes = Array.from({ length: holesOf(id) });
      return [id, { saved: true, files: 1, blocks: holes.map(() => 0), refused: holes.map(() => []) }];
    })),
  };
  saveGame(finished);
  const start = startNextDisk(loadGame());
  expect(start).toMatchObject({ disk: 5, processed: 18_550, done: nothingDoneOn(5), money: 300, scripts: finished.scripts, upgrades: finished.upgrades, guide: "crate", folder: "H:\\UNKNOWN\\NO_LABEL" });
  expect(currentMail(start)).toBe("mysteries");
  expect(guideStep(answerGuide(start))).toEqual({ id: "dat" });
  expect(answerGuide(answerGuide(start)).guide).toBeNull();
  expect([nextScript(start), nextManual(start), nextUpgrade(start)]).toEqual(["dat", "cards", "slippers"]);
  saveGame(start);
  expect(loadGame()).toEqual(start);

  balance.disks[4].crashShare = 0;
  const bought = upgradeUpTo(buyScript({ ...skipGuide(start), money: 999_999 }, "dat"), "cpu6");
  expect(nextUpgrade(bought)).toBeUndefined();
  const end = finish(runScript(fill(bought, "dat", 0, 0, 0), "dat", "H:\\UNKNOWN"));
  const files = idsOf(end.done).map((id) => fileAt(1999, id));
  expect(files.length).toBeGreaterThan(100);
  expect(new Set(files.map(({ extension }) => extension))).toEqual(new Set(["DAT"]));
  expect(new Set(files.map(({ problem }) => problem))).toEqual(new Set(["none", "misnamed", "empty"]));

  // Un inconnu : ni ce script, ni celui des fichiers sains. Seul le joueur le valide.
  const folder = foldersOf(5).find(({ files: ids }) => ids.some((id) => fileAt(1999, id).problem === "unknown"))!;
  const unknown = folder.files.find((id) => fileAt(1999, id).problem === "unknown")!;
  const after = (["dat", "approval"] as const).reduce((state, id) => finish(runScript(state, id, folder.path)), end);
  expect(idsOf(after.done)).not.toContain(unknown);
  const decided = decide(advance(openFile(after, unknown), 99_999), "validate");
  expect(decided.lastDecision).toMatchObject({ fileId: unknown, right: true });

  const running = ["AIRPORT", "KITCHEN", "WEATHER", "ZOO", "SCHOOL", "BANK", "HOTEL"].reduce((state, name) => runScript(state, "dat", `H:\\${name}`), end);
  expect(running.runs).toHaveLength(6);
  saveGame(running);
  expect(loadGame()).toEqual(running);
  balance.disks[4].crashShare = crashShares[4];
});

test("après H:, un stagiaire passe tous les scripts sur le dossier qu'on lui confie, seul et plus lentement", () => {
  const before = <T extends { disk?: number }>(list: T[]) => list.filter(({ disk = 1 }) => disk < 6);
  const finished: GameState = {
    ...rich, disk: 5, phase: "finished", done: doneOf(5, foldersOf(5).flatMap(({ files }) => files)), processed: 38_550, byScripts: 20_000, folder: "H:", money: 300, crashed: [], guide: null,
    upgrades: ["ram", "inspector", "mouse", ...before(balance.manualUpgrades).map(({ id }) => id), ...before(balance.autoexec.upgrades).map(({ id }) => id)],
    scripts: Object.fromEntries(balance.autoexec.scripts.map(({ id }) => {
      const holes = Array.from({ length: holesOf(id) });
      return [id, { saved: true, files: 1, blocks: holes.map(() => 0), refused: holes.map(() => []) }];
    })),
  };
  saveGame(finished);
  const start = startNextDisk(loadGame());
  expect(start).toMatchObject({ disk: 6, processed: 38_550, money: 300, guide: "convoy", interns: {}, folder: "I:\\CASTLE\\DUNGEON" });
  expect(currentMail(start)).toBe("reinforcements");
  expect(guideStep(answerGuide(start))).toEqual({ id: "intern" });
  expect([nextScript(start), nextManual(start), nextUpgrade(start)]).toEqual([undefined, "carpet", "abbreviations"]);
  expect(canHire(start, "first")).toBe(false);
  expect(canHire({ ...finished, phase: "waiting", money: 999_999 }, "first")).toBe(false);

  balance.disks[5].crashShare = 0;
  const DUNGEON = "I:\\CASTLE\\DUNGEON";
  const hired = hire({ ...skipGuide(start), money: 999_999 }, "first");
  expect(hired.money).toBe(999_999 - balance.interns.list[0].cost);
  expect(hired.interns.first!.chat.map(({ kind }) => kind)).toEqual(["hello"]);
  expect(hire(hired, "first")).toBe(hired);
  // D'abord un dossier de fichiers, jamais un service ni le disque.
  expect(["I:", "I:\\CASTLE", DUNGEON].map((path) => canGive(hired, "first", path))).toEqual([false, false, true]);
  expect(giveOrder(hired, "first", "I:\\CASTLE")).toBe(hired);

  // Un seul script à la fois, pendant que le joueur lance les siens.
  const told = giveOrder(hired, "first", DUNGEON);
  expect(told.runs).toHaveLength(1);
  expect(told.interns.first!.order!.waiting).toHaveLength(9);
  expect(canOrder(told, "first", "I:\\CASTLE\\MOAT")).toBe(false);
  const both = runScript(told, "jpg", DUNGEON);
  expect([both.runs.length, ownRuns(both).length]).toEqual([2, 1]);
  expect(stopScript(both, "jpg").runs).toEqual(told.runs);
  const half = advance(both, 2_000);
  expect(orderProgress(half, "first")!.visited).toBeGreaterThan(3);
  saveGame(half);
  expect(loadGame()).toEqual(half);

  // Il finit seul, et il ne laisse que ce qu'aucun script ne sait faire.
  const work = workIn(hired, DUNGEON);
  const alone = finish(told);
  expect(alone).toMatchObject({ runs: [], byScripts: work });
  expect(workIn(alone, DUNGEON)).toBe(0);
  expect(alone.money - hired.money).toBe(alone.earned - alone.fees);
  expect(alone.log).toEqual([]);
  expect(alone.interns.first!.order).toBeNull();
  expect(alone.interns.first!.chat.at(-1)).toMatchObject({ kind: "finished", files: work, earned: alone.earned, fee: alone.fees });
  expect(suggestFolder(alone, "first")).toBe(suggestFolder(hired, "first"));
  expect(canOrder(alone, "first", DUNGEON)).toBe(false);
  // Le même travail par petits pas donne la même partie.
  let steps = told;
  while (steps.runs.length > 0) steps = advance(steps, 997);
  expect({ ...steps, playedMs: 0 }).toEqual({ ...alone, playedMs: 0 });

  // Arrêté, il garde ce qui est fait.
  const stopped = stopOrder(half, "first");
  expect([stopped.runs.length, stopped.byScripts]).toEqual([1, half.byScripts]);
  expect(stopped.interns.first!.chat.slice(-2).map(({ kind }) => kind)).toEqual(["stop", "stopped"]);
  expect(stopped.interns.first!.chat.at(-1)).toMatchObject({ files: orderProgress(half, "first")!.files });

  // Ses leçons : la vitesse, tout de suite, puis les services entiers.
  expect(nextTraining(hired, "first")!.id).toBe("typing");
  const faster = train(half, "first");
  expect(faster.runs.find(({ intern }) => intern)!.leftMs).toBeLessThanOrEqual(half.runs.find(({ intern }) => intern)!.leftMs);
  expect(faster.runs.find(({ intern }) => !intern)).toEqual(half.runs.find(({ intern }) => !intern));
  expect(canTrain({ ...half, money: 0 }, "first")).toBe(false);
  const trained = balance.interns.list[0].upgrades.reduce((state) => train(state, "first"), hired);
  expect(nextTraining(trained, "first")).toBeUndefined();
  expect(["I:", "I:\\CASTLE"].map((path) => canGive(trained, "first", path))).toEqual([false, true]);
  const department = advance(giveOrder(trained, "first", "I:\\CASTLE"), 30_000);
  saveGame(department);
  expect(loadGame()).toEqual(department);

  // Un fichier planté reste au joueur, et il le raconte.
  balance.disks[5].crashShare = 0.05;
  const crashed = finish(told);
  expect(crashed.crashed.length).toBeGreaterThan(5);
  expect(crashed.byScripts + crashed.crashed.length).toBe(work);
  expect(crashed.interns.first!.chat.filter(({ kind }) => kind === "crashed").length).toBe(crashed.crashed.length);
  balance.disks[5].crashShare = crashShares[5];
  // La discussion ne grandit pas sans fin.
  let chatty = hired;
  for (let index = 0; index < 40; index++) chatty = stopOrder(giveOrder(chatty, "first", DUNGEON), "first");
  expect(chatty.interns.first!.chat).toHaveLength(balance.interns.chatLines);

  // Le disque fini ferme sa commande.
  const all = foldersOf(6).flatMap(({ files }) => files);
  const last = all.find((id) => fileAt(1999, id).path === DUNGEON && fileAt(1999, id).problem === "none" && fileAt(1999, id).extension === "TXT")!;
  const done = all.filter((id) => id !== last);
  const ended = finish(giveOrder({ ...hired, done: doneOf(6, done), processed: 38_550 + done.length, byScripts: done.length }, "first", DUNGEON));
  expect(ended).toMatchObject({ phase: "finished", runs: [] });
  expect(ended.interns.first!.order).toBeNull();
  expect(ended.interns.first!.chat.at(-1)).toMatchObject({ kind: "finished", files: 1 });
  saveGame(ended);
  expect(loadGame()).toEqual(ended);

  // Une partie de la 0.15.0 reprend, lancements compris.
  const old = runScript({ ...skipGuide(start) }, "txt", DUNGEON);
  const { interns: _, runs, done: none, ...rest } = old;
  stored.set(SAVE_KEY, JSON.stringify({ version: 5, state: { ...rest, done: idsOf(none), runs: runs.map(({ intern: __, ...run }) => run) } }));
  expect(loadGame()).toEqual(old);
});

test("sur J:, le stagiaire apprend à trouver seul son prochain dossier, puis de plus en plus vite", () => {
  const J = 7;
  balance.disks[J - 1].crashShare = 0;
  const before = <T extends { disk?: number }>(list: T[]) => list.filter(({ disk = 1 }) => disk < J);
  const kevin = { upgrades: before(balance.interns.list[0].upgrades).map(({ id }) => id), order: null, searchLeftMs: 0, chat: [] };
  const finished: GameState = {
    ...rich, disk: 6, phase: "finished", done: doneOf(6, foldersOf(6).flatMap(({ files }) => files)), processed: 78_550, byScripts: 40_000, folder: "I:", money: 300, crashed: [], guide: null,
    upgrades: ["ram", "inspector", "mouse", ...before(balance.manualUpgrades).map(({ id }) => id), ...before(balance.autoexec.upgrades).map(({ id }) => id)],
    scripts: Object.fromEntries(balance.autoexec.scripts.map(({ id }) => {
      const holes = Array.from({ length: holesOf(id) });
      return [id, { saved: true, files: 1, blocks: holes.map(() => 0), refused: holes.map(() => []) }];
    })),
    interns: { first: kevin },
  };
  // Sur I:, cette leçon n'est pas en vente.
  expect(nextTraining(finished, "first")).toBeUndefined();
  saveGame(finished);
  const start = startNextDisk(loadGame());
  expect(start).toMatchObject({ disk: J, processed: 78_550, money: 300, guide: "gift", interns: { first: kevin }, folder: "J:\\NORTH_POLE\\NAUGHTY" });
  expect(currentMail(start)).toBe("holidays");
  expect(guideStep(answerGuide(start))).toEqual({ id: "lesson" });
  expect(answerGuide(answerGuide(start)).guide).toBeNull();
  expect([nextScript(start), nextManual(start), nextUpgrade(start), nextTraining(start, "first")?.id]).toEqual([undefined, "crown", "shorthand", "initiative"]);

  // Sans la leçon, il attend. Avec elle, il cherche aussitôt, trois minutes, même fenêtres fermées.
  const searching = ({ interns }: GameState) => interns.first!.searchLeftMs;
  const waiting = { ...skipGuide(start), money: 9_999_999 };
  expect([isBusy(waiting), isBusy(advance(waiting, 600_000))]).toEqual([false, false]);
  const taught = train(waiting, "first");
  expect([searching(taught), isBusy(taught)]).toEqual([180_000, true]);
  const half = advanceAway(taught, 90_000);
  expect([searching(half), half.runs.length]).toEqual([90_000, 0]);
  saveGame(half);
  expect(loadGame()).toEqual(half);
  const found = advance(half, 90_000);
  const first = suggestFolder(waiting, "first")!;
  expect(found.interns.first).toMatchObject({ searchLeftMs: 0, order: { folder: first } });
  expect(found.runs).toHaveLength(1);
  expect(found.interns.first!.chat.at(-1)).toMatchObject({ kind: "found", folder: first });
  saveGame(found);
  expect(loadGame()).toEqual(found);

  // Le joueur pressé confie un dossier lui-même, ou lui demande d'attendre : il n'en cherche plus.
  const given = giveOrder(half, "first", "J:\\CHEESE");
  expect(given.interns.first).toMatchObject({ searchLeftMs: 0, order: { folder: "J:\\CHEESE" } });
  const told = stopOrder(half, "first");
  expect(told.interns.first!.chat.slice(-2).map(({ kind }) => kind)).toEqual(["wait", "waiting"]);
  for (const state of [told, stopOrder(given, "first")]) {
    expect(isBusy(advance(state, 600_000))).toBe(false);
    saveGame(state);
    expect(loadGame()).toEqual(state);
  }

  // Un dossier fini lance la recherche suivante. Une leçon de plus la raccourcit, même commencée.
  const busy = advance(given, 1000);
  const end = advance(busy, orderProgress(busy, "first")!.leftMs);
  expect(end.interns.first!.chat.map(({ kind }) => kind)).toContain("finished");
  expect(searching(end)).toBeGreaterThan(170_000);
  expect(balance.interns.list[0].upgrades.flatMap(({ searchMs }) => searchMs ?? [])).toEqual([180_000, 120_000, 75_000, 40_000, 20_000, 8000, 2000]);
  const faster = train(train(half, "first"), "first");
  expect(searching(faster)).toBe(90_000);
  const all = balance.interns.list[0].upgrades.filter(({ disk }) => disk === J);
  const expert = all.reduce((state) => train(state, "first"), waiting);
  expect(nextTraining(expert, "first")).toBeUndefined();
  expect(searching(expert)).toBe(2000);

  // Seul, il enchaîne les dossiers jusqu'à ce qu'il ne reste plus rien pour les scripts.
  const left = ["J:\\CHEESE", "J:\\MAGIC", "J:\\SPACE"].flatMap((path) => filesUnder(path));
  const kept = new Set(left);
  const rest = foldersOf(J).flatMap(({ files }) => files).filter((id) => !kept.has(id));
  let alone: GameState = { ...expert, done: doneOf(J, rest), processed: 78_550 + rest.length, byScripts: rest.length };
  for (let index = 0; index < 200 && isBusy(alone); index++) alone = advance(alone, 10_000);
  expect(alone.interns.first!.chat.filter(({ kind }) => kind === "found")).toHaveLength(3);
  expect(workIn(alone, "J:")).toBe(0);
  expect(alone.interns.first).toMatchObject({ searchLeftMs: 0, order: null });

  // Sur un disque neuf, il se remet à chercher tout seul.
  expect(searching(startSearches({ ...alone }))).toBe(2000);
  balance.disks[J - 1].crashShare = crashShares[J - 1];
});

test("des scripts cochés partent ensemble sur un dossier, tant qu'il y a de la place", () => {
  const ids = ["txt", "doc", "xls", "jpg"] as const;
  const repaired = Object.fromEntries(ids.map((id) => [id, { saved: true, files: 1, blocks: Array(holesOf(id)).fill(0), refused: Array(holesOf(id)).fill([]) }]));
  const ready: GameState = { ...rich, scripts: repaired, upgrades: [...rich.upgrades, "subfolders", "secondScript", "thirdScript"] };
  const names = (state: GameState) => state.runs.map(({ script }) => script);
  const department = foldersOf(1).find(({ path, files, parent }) => parent !== null && files.length === 0 && ids.every((id) => targetsLeft(ready, id, path) > 0))!.path;
  const running = runScripts(ready, ids, department);
  expect(names(running)).toEqual(["txt", "doc", "xls"]);
  expect(new Set(running.runs.map(({ fileId }) => fileId)).size).toBe(3);
  // Déjà en route, ou plus de place : rien ne change, et le journal ne dit rien.
  expect(runScripts(running, ids, department)).toBe(running);
  // Celui qui n'a rien à faire ici laisse sa place au suivant.
  const noText = { ...ready, done: doneOf(1, filesUnder(department).filter((id) => fileAt(1999, id).extension === "TXT")) };
  expect(targetsLeft(noText, "txt", department)).toBe(0);
  expect(names(runScripts(noText, ids, department))).toEqual(["doc", "xls", "jpg"]);
  expect(runScripts(ready, [], department)).toBe(ready);
});

test("sur K:, trois stagiaires de plus s'embauchent un par un, déjà formés, et se partagent le disque", () => {
  const K = 8;
  balance.disks[K - 1].crashShare = 0;
  const before = <T extends { disk?: number }>(list: T[]) => list.filter(({ disk = 1 }) => disk < K);
  const kevin = { upgrades: balance.interns.list[0].upgrades.map(({ id }) => id), order: null, searchLeftMs: 0, chat: [] };
  const finished: GameState = {
    ...rich, disk: 7, phase: "finished", done: doneOf(7, foldersOf(7).flatMap(({ files }) => files)), processed: 153_550, byScripts: 75_000, folder: "J:", money: 300, crashed: [], guide: null,
    upgrades: ["ram", "inspector", "mouse", ...before(balance.manualUpgrades).map(({ id }) => id), ...before(balance.autoexec.upgrades).map(({ id }) => id)],
    scripts: Object.fromEntries(balance.autoexec.scripts.map(({ id }) => {
      const holes = Array.from({ length: holesOf(id) });
      return [id, { saved: true, files: 1, blocks: holes.map(() => 0), refused: holes.map(() => []) }];
    })),
    interns: { first: kevin },
  };
  expect(internsOn(finished)).toEqual(["first"]);
  saveGame(finished);
  const start = startNextDisk(loadGame());
  expect(start).toMatchObject({ disk: K, processed: 153_550, money: 300, guide: "ferry", folder: "K:\\PENGUINS\\TUXEDOS" });
  expect(currentMail(start)).toBe("recruits");
  expect(guideStep(answerGuide(start))).toEqual({ id: "crew" });
  expect(answerGuide(answerGuide(start)).guide).toBeNull();
  expect([nextScript(start), nextManual(start), nextUpgrade(start), nextTraining(start, "first")]).toEqual([undefined, "autograph", "initials", undefined]);

  // Le disque est lent : un même type de fichier y prend deux fois plus de temps.
  const text = (disk: number) => foldersOf(disk).flatMap(({ files }) => files).find((id) => fileAt(1999, id).extension === "TXT")!;
  const ms = [scriptMs({ ...start, disk: 7 }, text(7)), scriptMs(start, text(K))];
  expect(ms[1]).toBe(2 * ms[0]);

  // Un seul candidat se montre à la fois.
  const waiting: GameState = { ...skipGuide(start), money: 9_999_999 };
  expect(internsOn(waiting)).toEqual(["first", "second"]);
  expect([canHire(waiting, "second"), canHire(waiting, "third"), canHire({ ...waiting, money: 0 }, "second")]).toEqual([true, false, false]);
  const two = hire(waiting, "second");
  expect(internsOn(two)).toEqual(["first", "second", "third"]);
  // À l'embauche, il cherche déjà, et sait prendre un service entier.
  const { searchMs } = balance.interns.list[1];
  expect(two.interns.second).toMatchObject({ searchLeftMs: searchMs, upgrades: [], order: null });
  expect(canGive(two, "second", "K:\\CHESS")).toBe(true);
  saveGame(two);
  expect(loadGame()).toEqual(two);
  // Ses leçons sont à lui.
  const taught = train(two, "second");
  expect([taught.interns.second!.upgrades, taught.interns.first!.upgrades.length]).toEqual([["highlighters"], kevin.upgrades.length]);
  saveGame(taught);
  expect(loadGame()).toEqual(taught);
  stored.set(SAVE_KEY, JSON.stringify({ version: 7, state: { ...two, interns: { ...two.interns, second: { ...two.interns.second, upgrades: ["typing"] } } } }));
  expect(loadGame()).toEqual(two);

  // Toute l'équipe au travail : un service chacun.
  const team = (["third", "fourth"] as const).reduce(hire, two);
  // Cochés, ils partent d'un coup : chacun son service, ou tous le même si le joueur l'a choisi.
  const places = (state: GameState) => Object.values(state.interns).map(({ order }) => order?.folder);
  const sent = giveOrders(team, ["second", "third", "fourth"], null);
  expect(places(sent)[0]).toBeUndefined();
  expect(new Set(places(sent).slice(1)).size).toBe(3);
  expect(sent.runs).toHaveLength(3);
  expect(places(giveOrders(team, ["second", "third"], "K:\\CHESS"))).toEqual([undefined, "K:\\CHESS", "K:\\CHESS", undefined]);
  // Celui qui travaille garde son dossier, et un candidat ne reçoit rien.
  expect(places(giveOrders(sent, ["first", "second"], null)).slice(1)).toEqual(places(sent).slice(1));
  expect(giveOrders(sent, ["second"], "K:\\CHESS")).toBe(sent);
  expect(giveOrders(two, ["third"], null)).toBe(two);
  expect(internsOn(team)).toEqual(["first", "second", "third", "fourth"]);
  const busy = advance(startSearches(team), 91_000);
  const folders = Object.values(busy.interns).map(({ order }) => order!.folder);
  expect(new Set(folders).size).toBe(4);
  expect(busy.runs).toHaveLength(4);
  saveGame(busy);
  expect(loadGame()).toEqual(busy);

  // Quand il ne reste qu'un service, ils s'y mettent ensemble, puis s'arrêtent tous.
  const kept = new Set(filesUnder("K:\\CHESS"));
  const rest = foldersOf(K).flatMap(({ files }) => files).filter((id) => !kept.has(id));
  let last: GameState = startSearches({ ...team, done: doneOf(K, rest), processed: 153_550 + rest.length, byScripts: rest.length });
  let together = 0;
  for (let index = 0; index < 400 && isBusy(last); index++) {
    last = advance(last, 5000);
    together = Math.max(together, last.runs.length);
  }
  expect(together).toBeGreaterThan(1);
  expect(workIn(last, "K:")).toBe(0);
  expect(isBusy(last)).toBe(false);
  // Aucun fichier compté deux fois.
  expect(last.byScripts).toBe(last.done.count);
  expect(Object.values(last.interns).every(({ chat }) => chat.every((line) => line.kind !== "finished" || line.files > 0))).toBe(true);
  balance.disks[K - 1].crashShare = crashShares[K - 1];
});

test("sur L:, les trois derniers stagiaires complètent l'équipe : sept services à la fois", () => {
  const L = 9;
  balance.disks[L - 1].crashShare = 0;
  const before = <T extends { disk?: number }>(list: T[]) => list.filter(({ disk = 1 }) => disk < L);
  const old = Object.fromEntries(balance.interns.list.slice(0, 4).map(({ id, upgrades }) => [id, { upgrades: upgrades.map((upgrade) => upgrade.id), order: null, searchLeftMs: 0, chat: [] }]));
  const finished: GameState = {
    ...rich, disk: 8, phase: "finished", done: everythingDone(8), processed: 278_550, byScripts: 125_000, folder: "K:", money: 300, crashed: [], guide: null,
    upgrades: ["ram", "inspector", "mouse", ...before(balance.manualUpgrades).map(({ id }) => id), ...before(balance.autoexec.upgrades).map(({ id }) => id)],
    scripts: Object.fromEntries(balance.autoexec.scripts.map(({ id }) => {
      const holes = Array.from({ length: holesOf(id) });
      return [id, { saved: true, files: 1, blocks: holes.map(() => 0), refused: holes.map(() => []) }];
    })),
    interns: old,
  };
  saveGame(finished);
  const start = startNextDisk(loadGame());
  expect(start).toMatchObject({ disk: L, processed: 278_550, money: 300, guide: "hike", folder: "L:\\SNOWMEN\\CARROTS" });
  expect(currentMail(start)).toBe("volunteers");
  expect(guideStep(answerGuide(start))).toEqual({ id: "lineup" });
  expect(answerGuide(answerGuide(start)).guide).toBeNull();
  expect([nextManual(start), nextUpgrade(start)]).toEqual(["holiday", "silentLetters"]);
  // Les anciens cherchent dès l'arrivée, chacun à son rythme.
  expect(Object.values(start.interns).every(({ searchLeftMs }) => searchLeftMs > 0)).toBe(true);

  const waiting: GameState = { ...skipGuide(start), money: 9_999_999 };
  expect(internsOn(waiting)).toEqual(["first", "second", "third", "fourth", "fifth"]);
  const team = (["fifth", "sixth", "seventh"] as const).reduce(hire, waiting);
  expect(internsOn(team)).toHaveLength(7);
  const taught = balance.interns.list.slice(4).reduce((state, { id, upgrades }) => upgrades.reduce((current) => train(current, id), state), team);
  expect(balance.interns.list.map(({ id }) => nextTraining(taught, id))).toEqual(Array.from({ length: 7 }, () => undefined));
  saveGame(taught);
  expect(loadGame()).toEqual(taught);
  const busy = advance(taught, 12_000);
  expect(new Set(Object.values(busy.interns).map(({ order }) => order!.folder)).size).toBe(7);
  expect(busy.runs).toHaveLength(7);
  saveGame(busy);
  expect(loadGame()).toEqual(busy);

  // Le dernier fichier finit le disque.
  const all = filesUnder("L:");
  const id = all.find((file) => fileAt(1999, file).correctAction === "validate")!;
  const almost: GameState = { ...waiting, done: doneOf(L, all.filter((file) => file !== id)), processed: 503_549, byScripts: 224_999, interns: old };
  const end = decide(advance(openFile(almost, id), balance.analysisMs), "validate");
  expect(end).toMatchObject({ phase: "finished", processed: 503_550 });
  expect(currentMail(end)).toBe("thunderstruck");
  expect(summary(end)).toMatchObject({ processed: 225_000, remaining: 496_450 });
  balance.disks[L - 1].crashShare = crashShares[L - 1];
}, 20_000);

test("sur M:, l'équipe finit le disque, une dernière leçon chacun, et il reste 50 fichiers", () => {
  const M = 10;
  balance.disks[M - 1].crashShare = 0;
  const before = <T extends { disk?: number }>(list: T[]) => list.filter(({ disk = 1 }) => disk < M);
  const finished: GameState = {
    ...rich, disk: 9, phase: "finished", done: everythingDone(9), processed: 503_550, byScripts: 225_000, folder: "L:", money: 300, crashed: [], guide: null,
    upgrades: ["ram", "inspector", "mouse", ...before(balance.manualUpgrades).map(({ id }) => id), ...before(balance.autoexec.upgrades).map(({ id }) => id)],
    scripts: Object.fromEntries(balance.autoexec.scripts.map(({ id }) => {
      const holes = Array.from({ length: holesOf(id) });
      return [id, { saved: true, files: 1, blocks: holes.map(() => 0), refused: holes.map(() => []) }];
    })),
    interns: Object.fromEntries(balance.interns.list.map(({ id, upgrades }) => [id, { upgrades: before(upgrades).map((upgrade) => upgrade.id), order: null, searchLeftMs: 0, chat: [] }])),
  };
  saveGame(finished);
  const start = startNextDisk(loadGame());
  expect(start).toMatchObject({ disk: M, processed: 503_550, money: 300, guide: "moving", folder: "M:\\ODD_SOCKS\\LEFT" });
  expect(currentMail(start)).toBe("eve");
  expect(guideStep(answerGuide(start))).toEqual({ id: "armchair" });
  expect(answerGuide(answerGuide(start)).guide).toBeNull();
  expect([nextManual(start), nextUpgrade(start)]).toEqual(["season", "telepathy"]);

  const waiting: GameState = { ...skipGuide(start), money: 9_999_999 };
  expect(internsOn(waiting)).toHaveLength(7);
  const taught = balance.interns.list.reduce((state, { id }) => train(state, id), waiting);
  expect(balance.interns.list.map(({ id }) => nextTraining(taught, id))).toEqual(Array.from({ length: 7 }, () => undefined));
  const busy = advance(taught, 12_000);
  expect(new Set(Object.values(busy.interns).map(({ order }) => order!.folder)).size).toBe(7);
  saveGame(busy);
  expect(loadGame()).toEqual(busy);

  // Le dernier fichier finit le disque, et le jeu tel qu'il est : aucun disque ne suit.
  const all = filesUnder("M:");
  const id = all.find((file) => fileAt(1999, file).correctAction === "validate")!;
  const almost: GameState = { ...waiting, done: doneOf(M, all.filter((file) => file !== id)), processed: 999_949, byScripts: 496_399, interns: finished.interns };
  const end = decide(advance(openFile(almost, id), balance.analysisMs), "validate");
  expect(end).toMatchObject({ phase: "finished", processed: 999_950 });
  expect(currentMail(end)).toBe("tearful");
  expect(summary(end)).toMatchObject({ processed: 496_400, remaining: 50 });
  expect(startNextDisk(end)).toBe(end);
  saveGame(end);
  expect(loadGame()).toEqual(end);
  balance.disks[M - 1].crashShare = crashShares[M - 1];
}, 30_000);

test("la recherche d'un autre dossier mène d'abord aux fichiers plantés", () => {
  const start: GameState = { ...skipGuide(startNextDisk({ ...rich, phase: "finished", processed: 1050, upgrades: ["ram", "inspector", "mouse", "glasses", "lamp", "retriever"] })) };
  const [here, , away] = foldersOf(2).filter(({ size }) => size > 0);
  const crashed = away.files[3];
  const searching: GameState = { ...start, folder: here.path, done: doneOf(2, here.files), processed: 1050 + here.size, byScripts: here.size, crashed: [crashed], searchLeftMs: 100 };
  expect(advance(searching, 100).fileId).toBe(crashed);
  expect(advance({ ...searching, crashed: [] }, 100).fileId).not.toBe(crashed);
});

test("un équilibrage plus rapide ou un achat disparu ne coûte que ce qui a changé, pas la partie", () => {
  const { fileMs } = balance.autoexec;
  const running = advance(runScript(fill(free, "txt", 0), "txt", LOGS), 100);
  saveGame(running);
  const before = fileMs.TXT;
  try {
    fileMs.TXT = before * 0.9;
    // Une liste d'achats neuve : les durées se calculent une fois par liste.
    const loaded = loadGame();
    expect(loaded).toEqual({ ...running, runs: [{ ...running.runs[0], leftMs: scriptMs(loaded, running.runs[0].fileId) }] });
    expect(loaded.runs[0].leftMs).toBeLessThan(running.runs[0].leftMs);
  } finally {
    fileMs.TXT = before;
  }

  // Toute une équipe au travail, sur K:. Brad perd une leçon, Tiffany le script qu'elle faisait tourner.
  const repaired = Object.fromEntries(balance.autoexec.scripts.map(({ id }) => [id, { blocks: Array(holesOf(id)).fill(0), refused: Array(holesOf(id)).fill([]), saved: true, files: 1 }]));
  const start: GameState = { ...skipGuide(startNextDisk({ ...rich, disk: 7, phase: "finished", processed: 153_550, money: 9_999_999, scripts: repaired })) };
  const busy = advance((["first", "second", "third", "fourth"] as const).reduce(hire, start), 95_000);
  const [second, fourth] = [busy.interns.second!, busy.interns.fourth!];
  expect([second.order, fourth.order]).not.toContain(null);
  const change = (state: unknown) => stored.set(SAVE_KEY, JSON.stringify({ version: 7, state }));
  change({
    ...busy,
    upgrades: [...busy.upgrades, "gone"],
    scripts: { ...busy.scripts, gone: repaired.txt },
    runs: busy.runs.map((run) => (run.intern === "second" ? { ...run, script: "gone" } : run)),
    log: [...busy.log, { kind: "nothing", script: "gone" }],
    interns: { ...busy.interns, gone: second, fourth: { ...fourth, upgrades: ["gone"], order: { ...fourth.order, waiting: [...fourth.order!.waiting, "gone"] }, chat: [...fourth.chat, { kind: "trained", upgrade: "gone", n: 99 }] } },
  });
  const after = loadGame();
  expect(after).toEqual({
    ...busy,
    runs: busy.runs.filter(({ intern }) => intern !== "second"),
    // Sans son script, elle cherche un autre dossier au lieu de rester sans rien faire.
    interns: { ...busy.interns, second: { ...second, order: null, searchLeftMs: balance.interns.list[1].searchMs } },
  });
  expect(stored.has(REFUSED_KEY)).toBe(false);
  expect(advance(after, 60_000).processed).toBeGreaterThan(after.processed);
});

test("une partie sur un disque que cette version n'a pas reprend au bilan du dernier disque, sans rien perdre", () => {
  const [last, next] = [balance.disks.length, balance.disks.length + 1];
  const [money, upgrades] = [123_456, ["ram", "inspector", "mouse", "glasses", "turbo", "fromLater"]];
  const scripts = { txt: { saved: true, files: 9, blocks: [0], refused: [[1]] } };
  const kevin = { upgrades: ["typing", "fromLater"], order: null, searchLeftMs: 0, chat: [{ kind: "trained", upgrade: "fromLater", n: 4 }] };
  stored.set(SAVE_KEY, JSON.stringify({ version: 7, state: { ...rich, disk: next, processed: 700_000, done: { first: 503_551, count: 1, pages: [] }, folder: "M:\\X", money, upgrades, scripts, interns: { first: kevin, later: kevin } } }));
  const back = loadGame();
  expect(back).toMatchObject({ seed: rich.seed, disk: last, phase: "finished", money, scripts, upgrades: upgrades.slice(0, 5), interns: { first: { upgrades: ["typing"], order: null } } });
  expect(Object.keys(back.interns)).toEqual(["first"]);
  saveGame(back);
  expect(loadGame()).toEqual(back);
});

test("dès E:, un dossier fini lance la recherche d'un autre, que les niveaux suivants raccourcissent", () => {
  const start: GameState = { ...skipGuide(startNextDisk({ ...rich, phase: "finished", processed: 1050, upgrades: ["ram", "inspector", "mouse", "glasses", "lamp"] })), money: 9999 };
  expect(canBuy(rich, "retriever")).toBe(false);
  expect(canBuy(start, "biscuits")).toBe(false);
  const folders = foldersOf(2);
  const here = folders.find(({ files }) => files.includes(1051))!;
  const lastOf = (state: GameState): GameState => {
    const done = here.files.slice(1);
    return decide(advance(openFile({ ...state, done: doneOf(2, done), processed: state.processed + done.length, byScripts: done.length }, 1051), 99_999), "validate");
  };
  // Sans l'amélioration, rien ne change. L'acheter à ce moment lance la recherche.
  const stuck = lastOf(start);
  expect(stuck).toMatchObject({ phase: "waiting", searchLeftMs: 0 });
  expect(buy(stuck, "retriever").searchLeftMs).toBe(4000);

  const owner = buy(start, "retriever");
  expect(owner.searchLeftMs).toBe(0);
  const searching = lastOf(owner);
  expect(searching).toMatchObject({ phase: "waiting", fileId: null, searchLeftMs: 4000 });
  const half = advance(searching, 1000);
  saveGame(half);
  expect(loadGame()).toEqual(half);
  expect(buy(buy(half, "coffee"), "biscuits").searchLeftMs).toBe(2000);
  const next = folders.slice(folders.indexOf(here) + 1).find(({ files }) => files.length > 0)!;
  const found = advance(half, 3000);
  expect(found).toMatchObject({ phase: "analyzing", fileId: next.files[0], folder: next.path, searchLeftMs: 0 });
  // Le joueur qui choisit lui-même arrête la recherche.
  expect(advance(openFolder(half, next.path), 9999).fileId).toBeNull();
  expect(advance(stopSearch(half), 9999).fileId).toBeNull();
  expect(openFile(half, next.files[3])).toMatchObject({ fileId: next.files[3], searchLeftMs: 0 });
  // Le troisième niveau attend F:, où une partie passée par E: sans rien acheter trouve encore le premier.
  expect(nextManual({ ...owner, upgrades: [...owner.upgrades, "coffee", "biscuits", "monitor", "chair"] })).toBeUndefined();
  expect(nextManual({ ...owner, disk: 3, upgrades: [...owner.upgrades, "coffee", "biscuits", "monitor", "chair"] })).toBe("scooter");
  expect(nextManual({ ...start, disk: 3 })).toBe("retriever");
  // Une partie de la 0.10.0 reprend, sans recherche en cours.
  const { searchLeftMs: _, ...old } = stuck;
  stored.set(SAVE_KEY, JSON.stringify({ version: 4, state: { ...old, done: idsOf(stuck.done) } }));
  expect(loadGame()).toEqual(stuck);
});
