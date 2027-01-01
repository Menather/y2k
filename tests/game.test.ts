import { expect, test } from "vitest";
import {
  advance, answerGuide, balance, buy, currentFile, currentMail, decide, feedbackMessage, filesLeft, foldersOf, guideStep, heldByGuide, isDone, newGame, nextFile, openFile, openFolder, readMail, skipGuide, suggestedAction, summary,
  type FileAction, type GameState,
} from "../src/game";
import { idsOf } from "./done";

/** Ouvre le fichier suivant, ou le premier à traiter ailleurs si le dossier est fini, et finit l'analyse. */
const ready = (state: GameState): GameState => {
  const left = foldersOf(0).flatMap((folder) => folder.files).find((id) => !isDone(state.done, id));
  const open = state.phase === "waiting" ? openFile(state, nextFile(state) ?? left) : state;
  return advance(open, balance.analysisMs);
};
const finishFolder = (state: GameState): GameState => {
  let next = answer(ready(state), true);
  while (nextFile(next) !== null || next.phase === "analyzing") next = answer(ready(next), true);
  return next;
};
const rich: GameState = { ...newGame(1999), money: 1000 };

function answer(state: GameState, right: boolean): GameState {
  const good = currentFile(state)!.correctAction;
  const actions: FileAction[] = ["validate", "correct", "delete"];
  return decide(state, right ? good : actions.find((action) => action !== good)!);
}

test("il faut ouvrir puis analyser avant de décider", () => {
  const start = newGame(1999);
  expect(currentFile(start)).toBeNull();
  expect(decide(start, "validate")).toBe(start);
  const open = openFile(start);
  expect(openFile(open)).toBe(open);
  expect(decide(open, "validate")).toBe(open);
  expect(advance(open, balance.analysisMs - 1).phase).toBe("analyzing");
  expect(advance(open, balance.analysisMs).phase).toBe("deciding");
});

test("une bonne réponse paie le fichier, une erreur paie 1 $ et compte quand même", () => {
  const state = ready(newGame(1999));
  const good = answer(state, true);
  expect(good).toMatchObject({ processed: 1, right: 1, money: currentFile(state)!.reward, phase: "waiting" });
  const bad = answer(state, false);
  expect(bad).toMatchObject({ processed: 1, right: 0, money: 1, phase: "waiting" });
  expect(feedbackMessage(good)).not.toBe(feedbackMessage(bad));
});

test("un achat se paie une fois, et seulement avec assez d'argent", () => {
  const poor = { ...rich, money: 17 };
  expect(buy(poor, "ram")).toBe(poor);
  const bought = buy(rich, "ram");
  expect(bought.money).toBe(1000 - 18);
  expect(buy(bought, "ram")).toBe(bought);
});

test("la mémoire accélère l'analyse, même celle en cours", () => {
  expect(openFile(rich).analysisLeftMs).toBe(2400);
  expect(openFile(buy(rich, "ram")).analysisLeftMs).toBe(1000);
  expect(buy(openFile(rich), "ram").analysisLeftMs).toBe(1000);
  expect(buy(advance(openFile(rich), 2000), "ram").analysisLeftMs).toBe(400);
});

test("File Inspector 1.1 conseille la bonne action, une fois l'analyse finie", () => {
  expect(suggestedAction(ready(rich))).toBeNull();
  const upgraded = openFile(buy(rich, "inspector"));
  expect(suggestedAction(upgraded)).toBeNull();
  const done = advance(upgraded, balance.analysisMs);
  expect(suggestedAction(done)).toBe(currentFile(done)!.correctAction);
});

test("la souris ouvre le fichier suivant, dès l'achat", () => {
  expect(buy(rich, "mouse").phase).toBe("analyzing");
  const next = answer(ready(buy(rich, "mouse")), true);
  expect(next).toMatchObject({ phase: "analyzing", processed: 1 });
  expect(currentFile(next)!.id).toBe(2);
});

test("la démo s'arrête au 50e fichier, même avec la souris", () => {
  for (const start of [newGame(7), buy(rich, "mouse")]) {
    let state = start;
    while (state.phase !== "finished") state = answer(ready(state), true);
    expect(summary(state)).toMatchObject({ processed: 50, right: 50, remaining: 999_950 });
    expect(currentFile(state)).toBeNull();
    expect(openFile(state)).toBe(state);
    expect(advance(state, 1000)).toBe(state);
  }
});

test("sur chaque graine, les 50 fichiers sont là, valides, avec une seule bonne action, et la démo se finit", () => {
  const actions: FileAction[] = ["validate", "correct", "delete"];
  const tree = foldersOf(0);
  for (let seed = 0; seed < 40; seed++) {
    // La moitié des parties passe le tutoriel : ses fichiers se traitent alors comme les autres.
    let state = seed % 2 ? skipGuide(newGame(seed * 7919)) : newGame(seed * 7919);
    const seen = new Set<number>();
    while (state.phase !== "finished") {
      state = ready(state);
      const file = currentFile(state)!;
      const family = balance.families[file.extension];
      expect(seen.has(file.id)).toBe(false);
      seen.add(file.id);
      expect(tree.find(({ path }) => path === file.path)?.files).toContain(file.id);
      expect(file.name).toMatch(/^[^\\/:*?"<>|]+\.[a-z]{3}$/);
      expect(file.sizeKb).toBeGreaterThanOrEqual(family.sizeKb[0]);
      expect(file.sizeKb).toBeLessThanOrEqual(family.sizeKb[1]);
      const tries = actions.map((action) => decide(state, action));
      // Une seule est juste, et aucune ne bloque : même une erreur fait avancer.
      expect(tries.filter((next) => next.lastDecision!.right)).toHaveLength(1);
      for (const next of tries) expect(next.processed).toBe(state.processed + 1);
      // Une partie sur quatre se trompe à chaque fichier : elle doit finir aussi.
      state = tries.find((next) => next.lastDecision!.right === (seed % 4 !== 3))!;
    }
    expect([...seen].sort((a, b) => a - b)).toEqual(Array.from({ length: 50 }, (_, index) => index + 1));
    expect(summary(state)).toMatchObject({ processed: 50, right: seed % 4 !== 3 ? 50 : 0, remaining: 999_950 });
  }
});

test("les messages arrivent au début, au 40e fichier et au dernier, et se lisent une fois", () => {
  let state = newGame(1999);
  const arrivals: [number, string][] = [];
  for (;;) {
    const mail = currentMail(state);
    if (state.readMail !== mail) {
      arrivals.push([state.processed, mail]);
      state = readMail(state);
      expect(readMail(state)).toBe(state);
    }
    if (state.phase === "finished") break;
    state = answer(ready(state), true);
  }
  expect(arrivals).toEqual([[0, "assignment"], [balance.budgetMailAt, "budget"], [balance.demoFiles, "congratulations"]]);
});

test("le joueur ouvre les fichiers dans l'ordre qu'il veut, une seule fois chacun", () => {
  const start = skipGuide(newGame(1999));
  const third = openFile(start, 3);
  expect(currentFile(third)!.id).toBe(3);
  expect(openFile(third, 3)).toBe(third);
  const instead = openFile(ready(third), 20);
  expect(instead).toMatchObject({ phase: "analyzing", fileId: 20, processed: 0, folder: currentFile(instead)!.path });
  const decided = answer(ready(third), true);
  expect(idsOf(decided.done)).toEqual([3]);
  expect(openFile(decided, 3)).toBe(decided);
  expect(openFile(decided, 51)).toBe(decided);
  expect(nextFile(decided)).toBe(4);
  expect(nextFile(answer(ready(decided), true))).toBe(1);
});

test("un dossier fini fait remonter jusqu'au premier où il reste du travail", () => {
  const start = newGame(1999);
  expect(start.folder).toBe("C:\\OFFICE\\SHARED\\OLD\\OLDER");
  const older = finishFolder(start);
  expect(older).toMatchObject({ processed: 4, phase: "waiting", folder: "C:\\OFFICE\\SHARED\\OLD" });
  expect(nextFile(older)).toBeNull();
  const old = finishFolder(openFile(older, 5));
  expect(old.folder).toBe("C:\\OFFICE\\SHARED");
  const office = finishFolder(openFile(old, 11));
  expect(office.folder).toBe("C:");
  expect(filesLeft(office.done, "C:\\OFFICE")).toBe(0);
});

test("la souris s'arrête à la fin du dossier", () => {
  const done = finishFolder(buy(rich, "mouse"));
  expect(done).toMatchObject({ processed: 4, phase: "waiting", fileId: null });
  expect(buy({ ...finishFolder(newGame(1999)), money: 1000 }, "mouse").phase).toBe("waiting");
});

test("parcourir les dossiers ne change rien d'autre", () => {
  const start = newGame(1999);
  expect(openFolder(start, "C:\\HR")).toEqual({ ...start, folder: "C:\\HR" });
  expect(openFolder(start, "C:\\NOWHERE")).toBe(start);
});

test("le responsable guide les quatre premiers fichiers, puis s'en va", () => {
  let state = newGame(1999);
  const steps: string[] = [];
  const note = () => {
    const step = guideStep(state)!;
    steps.push(step.id === "decide" ? step.problem : step.id);
  };
  note();
  state = answerGuide(state);
  for (const right of [true, true, false, true]) {
    note();
    expect(answerGuide(state)).toBe(state);
    state = openFile(state);
    note();
    state = advance(state, balance.analysisMs);
    note();
    state = answer(state, right);
  }
  note();
  state = answerGuide(state);
  note();
  expect(steps).toEqual([
    "welcome", "open", "analysis", "none", "next", "analysis", "damaged", "next", "analysis", "duplicate", "wrong", "analysis", "twoDigitYear",
    "upgrades", "goodbye",
  ]);
  expect(guideStep(answerGuide(state))).toBeNull();
  // Reprendre le travail sans répondre le fait partir aussi.
  expect(openFile(state, 5)).toMatchObject({ fileId: 5, guide: null });
});

test("pendant le tutoriel, seul son dossier s'ouvre, dans l'ordre qu'on veut", () => {
  const start = newGame(1999);
  expect(heldByGuide(start, 20)).toBe(true);
  expect(openFile(start, 20)).toBe(start);
  expect(openFile(start, 3)).toMatchObject({ fileId: 3, guide: "files" });
  expect(openFile(skipGuide(start), 20)).toMatchObject({ fileId: 20, guide: null });
});
