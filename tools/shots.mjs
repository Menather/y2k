// Captures du build, et échec si la console signale une erreur : npm run build && npm run shots
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
import { createServer, preview } from "vite";

const SIZES = [[1920, 1080], [1366, 768], [1280, 720]];
const server = await preview({ preview: { port: 4173, strictPort: false } });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
  args: ["--no-sandbox"],
  ignoreDefaultArgs: ["--hide-scrollbars"],
});
// Les règles du jeu, pour savoir quel fichier a quel problème.
const rules = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: "custom", logLevel: "error" });
const { balance, fileAt, filesUnder } = await rules.ssrLoadModule("/src/game/index.ts");
const { default: text } = await rules.ssrLoadModule("/data/text.json");
await rules.close();
// La sauvegarde note les fichiers traités par pages de 1 024 bits (src/game/done.ts). Ici, une liste de numéros se lit mieux.
const starts = [1, ...balance.disks.map((_, index) => balance.demoFiles + 1 + balance.disks.slice(0, index).reduce((sum, { files }) => sum + files, 0))];
const unpack = ({ version, state }) => {
  const ids = state.done.pages.flat().flatMap((word, index) => Array.from({ length: 32 }, (_, bit) => ((word >>> bit) & 1 ? state.done.first + index * 32 + bit : 0)).filter(Boolean));
  return { version, state: { ...state, done: ids } };
};
const pack = (state) => {
  const first = starts[state.disk];
  const files = state.disk === 0 ? balance.demoFiles : balance.disks[state.disk - 1].files;
  const words = Array.from({ length: Math.ceil(files / 1024) * 32 }, () => 0);
  for (const id of state.done) words[(id - first) >> 5] = (words[(id - first) >> 5] | (1 << ((id - first) & 31))) >>> 0;
  return { ...state, done: { first, count: state.done.length, pages: Array.from({ length: words.length / 32 }, (_, page) => words.slice(page * 32, page * 32 + 32)) } };
};
const errors = [];
mkdirSync("build/shots", { recursive: true });
// Le jeu au doigt, téléphone debout : le tutoriel, un script à trois blocs, puis chaque programme.
const phones = Promise.all([[390, 664], [360, 640]].map(async ([width, height]) => {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  const where = `sur téléphone en ${width} x ${height}`;
  const shot = (name) => page.screenshot({ path: `build/shots/phone-${width}x${height}-${name}.png` });
  const press = (name) => page.locator(".window.active").getByRole("button", { name, exact: true }).tap();
  const tab = (name) => page.locator(".window.active").getByRole("tab", { name }).tap();
  const answer = () => page.locator(".guide-buttons button").first().tap();
  // La bulle ne cache pas ce qu'elle montre, et la cible est à l'écran.
  const guided = async (name, target) => {
    await page.locator(".guide-ring").waitFor();
    await page.waitForTimeout(100);
    const problem = await page.evaluate((wanted) => {
      const box = document.querySelector(`[data-guide="${wanted}"]`).getBoundingClientRect();
      const talk = document.querySelector(".guide-bubble").getBoundingClientRect();
      if (box.right > innerWidth || box.bottom > innerHeight) return "hors de l'écran";
      return talk.left < box.right && talk.right > box.left && talk.top < box.bottom && talk.bottom > box.top ? "caché par la bulle" : null;
    }, target);
    if (problem) errors.push(`tutoriel, ${name} : ${target} ${problem} ${where}`);
    await shot(`guide-${name}`);
  };
  const logIn = async () => {
    await page.locator(".boot").tap();
    await page.locator(".login-buttons button").first().tap();
  };
  // Écrit, puis ferme le stockage : un script en cours ne peut plus sauvegarder par-dessus avant le rechargement.
  const change = async (edit) => {
    const { version, state } = unpack(await page.evaluate(() => JSON.parse(localStorage.getItem("y2k.save"))));
    await page.evaluate((json) => { localStorage.setItem("y2k.save", json); Storage.prototype.setItem = () => {}; }, JSON.stringify({ version, state: pack({ ...state, ...edit(state) }) }));
    await page.reload({ waitUntil: "networkidle" });
    await logIn();
  };
  const play = async () => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(server.resolvedUrls.local[0], { waitUntil: "networkidle" });
    await logIn();
    await page.locator(".guide-buttons").waitFor();
    await shot("welcome");
    await answer();
    await guided("open", "file");
    await page.locator('[data-guide="file"]').tap();
    await guided("analysis", "analysis");
    for (const [index, action] of ["validate", "correct", "delete", "correct"].entries()) {
      await page.locator(".inspector-found").waitFor();
      await guided(`decide-${index + 1}`, action);
      await page.locator(`[data-guide="${action}"]`).tap();
      if (index === 3) break;
      await guided(`next-${index + 1}`, "next");
      await page.locator('[data-guide="next"]').tap();
    }
    if ((await page.locator('[aria-selected="true"]').innerText()) !== "Upgrades") errors.push(`le tutoriel n'ouvre pas les améliorations ${where}`);
    await shot("guide-upgrades");
    await answer();
    await answer();
    if (await page.locator(".guide-bubble").count()) errors.push(`le responsable ne part pas ${where}`);
    // Couché, un message couvre le jeu ; redressé, la partie est toujours là.
    await page.setViewportSize({ width: height + 100, height: 340 });
    await page.locator(".upright").waitFor();
    await shot("lying");
    await page.setViewportSize({ width, height });
    await page.locator(".upright").waitFor({ state: "detached" });
    // Le premier disque : un script à trois blocs, son code lisible, puis lancé.
    await change((state) => ({ disk: 1, guide: null, folder: "D:", phase: "waiting", fileId: null, analysisLeftMs: 0, done: [], processed: 50, right: 0, lastDecision: null, money: 500, readMail: "monday", upgrades: ["ram", "inspector", "mouse"], runs: [], log: [],
      scripts: Object.fromEntries([["txt", 1], ["doc", 2], ["xls", 2], ["jpg", 2]].map(([id, holes]) => [id, { blocks: Array(holes).fill(0), refused: Array(holes).fill([]), saved: true, files: 5 }])) }));
    const mail = page.locator(".window.active .mail .push");
    if (await mail.count()) await mail.tap();
    if (await page.locator(".window.active").count()) await press("Minimize");
    await shot("desktop");
    await page.locator("#icon-autoexec").tap();
    await tab("Scripts");
    await page.locator(".autoexec-list button", { hasText: "DUPLICATE" }).tap();
    await shot("offer");
    await page.locator(".offer .push").tap();
    if ((await page.locator(".repair-code").evaluate((code) => code.clientHeight)) < 100) errors.push(`script illisible ${where}`);
    await shot("repair");
    for (const name of ["DIFFERENT", "ORIGINAL", "DELETE"]) await press(name);
    await press("Save");
    await page.locator('[data-guide="folder"]').tap();
    await shot("folders");
    await page.locator(".folders button").nth(1).tap();
    await press("Run");
    await page.waitForTimeout(1500);
    await shot("running");
    await tab("Upgrades");
    await page.locator(".offer .push").tap();
    await shot("bought");
    await press("Minimize");
    // Le disque I: : embaucher le stagiaire, lui confier un dossier.
    await change(() => ({ disk: 6, folder: "I:\\CASTLE\\DUNGEON", processed: 38550, readMail: "reinforcements", money: 1234567, interns: {}, phase: "waiting", fileId: null, analysisLeftMs: 0, done: [], runs: [], log: [], crashed: [], byScripts: 0, right: 0, lastDecision: null,
      upgrades: ["ram", "inspector", "mouse"],
      scripts: Object.fromEntries(balance.autoexec.scripts.map(({ id }) => [id, { blocks: text.autoexec.scripts[id].blocks.map(() => 0), refused: text.autoexec.scripts[id].blocks.map(() => []), saved: true, files: 1 }])) }));
    while (await page.locator(".window.active").count()) await press("Minimize");
    await page.locator("#icon-chat").tap();
    await shot("intern-offer");
    await page.locator(".chat-offer .push").tap();
    await press("Folder: I:\\AQUARIUM\\GOLDFISH");
    await shot("intern-folders");
    await page.locator(".chat .folders button").nth(2).tap();
    await press("Send");
    await page.locator(".chat-contacts", { hasText: "Busy" }).waitFor();
    await page.locator(".chat-training .push").tap();
    await page.waitForTimeout(800);
    await shot("intern-busy");
    if ((await page.locator(".chat-lines").evaluate((lines) => lines.clientHeight)) < 120) errors.push(`discussion illisible ${where}`);
    await press("Minimize");
    // Le disque J: : le stagiaire cherche lui-même son dossier.
    const learned = balance.interns.list[0].upgrades.filter(({ disk = 6 }) => disk < 7).map(({ id }) => id);
    await change((state) => ({ disk: 7, folder: "J:\\NORTH_POLE\\NAUGHTY", processed: 78550, readMail: "holidays", done: [], runs: [], interns: { first: { ...state.interns.first, upgrades: learned, order: null, searchLeftMs: 0 } } }));
    while (await page.locator(".window.active").count()) await press("Minimize");
    await page.locator("#icon-chat").tap();
    await page.locator(".chat-training .push").tap();
    await page.locator(".chat-contacts", { hasText: "Looking" }).waitFor();
    await shot("intern-searching");
    await press("Minimize");
    // Le disque K: : quatre stagiaires, quatre visages de front.
    await change((state) => ({ disk: 8, folder: "K:\\PENGUINS\\TUXEDOS", processed: 153550, readMail: "recruits", money: 1234567, done: [], runs: [], interns: { first: { ...state.interns.first, order: null, searchLeftMs: 0 } } }));
    while (await page.locator(".window.active").count()) await press("Minimize");
    await page.locator("#icon-chat").tap();
    for (const { id } of balance.interns.list.slice(1, 4)) {
      await page.locator(".chat-contacts button", { hasText: text.chat.names[id] }).tap();
      await shot(`crew-offer-${id}`);
      const hiddenFaces = await page.locator(".chat-contacts").evaluate((list) => list.scrollWidth - list.clientWidth);
      if (hiddenFaces > 0) errors.push(`les stagiaires dépassent de ${hiddenFaces} px ${where}`);
      await page.locator(".chat-offer .push").tap();
      await page.locator(".chat-lines").waitFor();
    }
    await shot("crew");
    if ((await page.locator(".chat-lines").evaluate((lines) => lines.clientHeight)) < 120) errors.push(`discussion de l'équipe illisible ${where}`);
    await press("Minimize");
    // Le disque L: : sept de front, puis la mosaïque d'un service entier.
    await change((state) => ({ disk: 9, folder: "L:\\SNOWMEN\\CARROTS", processed: 278550, readMail: "volunteers", money: 1234567, done: [], runs: [], interns: Object.fromEntries(Object.entries(state.interns).map(([id, intern]) => [id, { ...intern, order: null, searchLeftMs: 0 }])) }));
    while (await page.locator(".window.active").count()) await press("Minimize");
    await page.locator("#icon-chat").tap();
    for (const { id } of balance.interns.list.slice(4)) {
      await page.locator(".chat-contacts button", { hasText: text.chat.names[id] }).tap();
      await shot(`lineup-offer-${id}`);
      await page.locator(".chat-offer .push").tap();
      await page.locator(".chat-lines").waitFor();
    }
    await shot("lineup");
    await page.getByRole("checkbox", { name: "Check Gary" }).tap();
    await page.getByRole("checkbox", { name: "Check Biscuit" }).tap();
    await page.getByRole("button", { name: "Send (2)" }).waitFor();
    await shot("checked-interns");
    const faces = await page.locator(".chat-contacts").evaluate((list) => Math.max(list.scrollWidth - list.clientWidth, ...[...list.querySelectorAll("button")].map((button) => button.scrollWidth - button.clientWidth)));
    if (faces > 0) errors.push(`les sept stagiaires dépassent de ${faces} px ${where}`);
    if ((await page.locator(".chat-lines").evaluate((lines) => lines.clientHeight)) < 120) errors.push(`discussion des sept illisible ${where}`);
    await press("Minimize");
    await change((state) => ({ upgrades: [...state.upgrades, ...balance.autoexec.upgrades.filter(({ subfolders, runs }) => subfolders || runs).map(({ id }) => id)] }));
    while (await page.locator(".window.active").count()) await press("Minimize");
    await page.locator("#icon-autoexec").tap();
    await tab("Scripts");
    await page.locator(".autoexec-list button", { hasText: "FILE_APPROVAL" }).tap();
    await page.locator('[data-guide="folder"]').tap();
    await page.locator(".folders .department").first().tap();
    await press("Run");
    await page.waitForTimeout(600);
    await shot("big-mosaic");
    await tab("Scripts");
    for (const name of ["DLL_DEP", "ZIP_HEADER", "DOC"]) await page.getByRole("checkbox", { name: new RegExp(name) }).first().tap();
    await shot("checked-scripts-list");
    await page.locator(".autoexec-list button", { hasText: "FILE_APPROVAL" }).tap();
    await page.getByRole("button", { name: "Run (3)" }).waitFor();
    await shot("checked-scripts");
    await press("Minimize");
    // Le disque M: : la carte des fichiers plantés, dans l'onglet des améliorations, ouvre le premier.
    const crashes = filesUnder("M:\\MOLES\\MAPS").slice(10, 12);
    await change((state) => ({ disk: 10, folder: "M:\\ODD_SOCKS\\LEFT", processed: 503550, readMail: "eve", money: 0, done: [], runs: [], crashed: crashes, interns: Object.fromEntries(Object.entries(state.interns).map(([id, intern]) => [id, { ...intern, order: null, searchLeftMs: 0 }])) }));
    while (await page.locator(".window.active").count()) await press("Minimize");
    await page.locator("#icon-inspector").tap();
    await tab("Upgrades");
    await shot("crashed-card");
    await page.getByRole("button", { name: "Process Crashed files" }).tap();
    await page.locator(".inspector-file", { hasText: "M:\\MOLES\\MAPS" }).waitFor();
    await shot("crashed-file");
    await press("Minimize");
    // Chaque programme tient en largeur, avec sa fermeture à portée.
    for (const id of ["inspector", "explorer", "chat", "autoexec", "messages", "amp", "settings", "about"]) {
      await page.locator(`#icon-${id}`).tap();
      await page.locator(".window.active").waitFor();
      await page.waitForTimeout(150);
      await shot(id);
      const wide = await page.locator(".window.active").evaluate((frame) => [...frame.querySelectorAll("button")].some((button) => button.getBoundingClientRect().right > innerWidth) || frame.getBoundingClientRect().width > innerWidth);
      if (wide) errors.push(`${id} dépasse de l'écran ${where}`);
      await press("Minimize");
    }
    await page.locator("#start-button").tap();
    await shot("start-menu");
  };
  await play().catch(async (error) => {
    errors.push(`étape bloquée ${where} : ${error.message}`);
    await shot("blocked");
  });
}));
// Un navigateur qui refuse de garder la partie : le joueur est prévenu, une seule fois, et peut continuer.
const refusing = (async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.setDefaultTimeout(8000);
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new DOMException("refusé", "QuotaExceededError"); }; });
  await page.goto(server.resolvedUrls.local[0], { waitUntil: "networkidle" });
  await page.locator(".boot").click();
  await page.getByRole("button", { name: "Login", exact: true }).click();
  await page.getByRole("button", { name: "Skip training" }).click();
  const warning = page.locator(".window.active", { hasText: text.desktop.notSaved.message });
  await warning.waitFor();
  await page.screenshot({ path: "build/shots/1280x720-not-saved.png" });
  await page.keyboard.press("Enter");
  await warning.waitFor({ state: "detached" });
  await page.locator(".explorer-list [data-autofocus]").dblclick();
  await page.locator(".inspector-found").waitFor();
  await page.keyboard.press("v");
  await page.getByText("Files processed: 1").waitFor();
  if (await warning.count()) errors.push("l'avertissement de sauvegarde revient une deuxième fois");
  await page.close();
})().catch((error) => errors.push(`sauvegarde refusée : ${error.message}`));
// Une page par taille, chacune avec son propre stockage, toutes en même temps.
await Promise.all(SIZES.map(async ([width, height]) => {
  const page = await browser.newPage({ viewport: { width, height } });
  page.setDefaultTimeout(8000);
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  const shot = (name) => page.screenshot({ path: `build/shots/${width}x${height}-${name}.png` });
  const save = async () => unpack(await page.evaluate(() => JSON.parse(localStorage.getItem("y2k.save"))));
  const start = () => page.locator(".boot").click();
  const logIn = () => page.getByRole("button", { name: "Login", exact: true }).click();
  const press = (name) => page.getByRole("button", { name, exact: true }).click();
  const play = async () => {
  await page.goto(server.resolvedUrls.local[0], { waitUntil: "networkidle" });
  if ((await page.locator("#root > *").count()) === 0) errors.push(`page vide en ${width} x ${height}`);
  await shot("boot");
  // Dans l'explorateur, ouvre le premier travail à faire, en descendant les dossiers jusqu'à un fichier.
  const openFromExplorer = async () => {
    while (await page.locator(".active .explorer").count()) await page.locator(".explorer-list [data-autofocus]").dblclick();
  };
  // Une fenêtre tient en entier au-dessus de la barre des tâches.
  const checkFits = async (name) => {
    const bottom = await page.locator(".window.active").evaluate((element) => element.getBoundingClientRect().bottom);
    // Une hauteur peut tomber entre deux pixels.
    if (Math.floor(bottom) > height - 38) errors.push(`${name} dépasse de l'écran en ${width} x ${height}`);
  };
  // Le tutoriel : le responsable accueille, puis guide sur chaque fichier du premier dossier, tout au clavier.
  // Sans clignotement, pour que chaque capture montre le contour.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const bubble = page.locator(".guide-bubble");
  const guided = async (name, target) => {
    await page.waitForFunction((wanted) => {
      const ring = document.querySelector(".guide-ring")?.getBoundingClientRect();
      const box = document.querySelector(`[data-guide="${wanted}"]`)?.getBoundingClientRect();
      return ring && box && Math.abs(ring.left + 5 - box.left) < 1 && Math.abs(ring.top + 5 - box.top) < 1;
    }, target, { timeout: 5000 }).catch(() => errors.push(`tutoriel, ${name} : ${target} n'est pas entouré en ${width} x ${height}`));
    const hidden = await page.evaluate((wanted) => {
      const box = document.querySelector(`[data-guide="${wanted}"]`).getBoundingClientRect();
      const talk = document.querySelector(".guide-bubble").getBoundingClientRect();
      return talk.left < box.right && talk.right > box.left && talk.top < box.bottom && talk.bottom > box.top;
    }, target);
    if (hidden) errors.push(`tutoriel, ${name} : la bulle cache ${target} en ${width} x ${height}`);
    await shot(`guide-${name}`);
  };
  // La connexion, au clavier : les réglages, recommencer, annuler, puis entrer.
  await page.keyboard.press("Enter");
  await page.locator(".login-buttons").waitFor();
  await shot("login");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.locator(".settings").waitFor();
  await shot("login-settings");
  await page.keyboard.press("Enter");
  await page.locator(".message-box").waitFor();
  await shot("login-start-over");
  await page.keyboard.press("Enter");
  await page.locator(".settings").waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".login-buttons").waitFor();
  if (!(await page.locator(".login-buttons button").nth(1).evaluate((button) => button === document.activeElement))) errors.push("connexion : le clavier ne revient pas sur Settings");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await page.locator(".guide-buttons button").first().waitFor();
  await page.waitForTimeout(100);
  await shot("guide-welcome");
  await checkFits("MillenniOS Explorer");
  await page.keyboard.press("Enter");
  await guided("open", "file");
  await page.locator(".explorer-tree button", { hasText: "RECEPTION" }).click();
  await page.locator(".explorer-list .explorer-row").nth(1).dblclick();
  if (!(await page.locator(".explorer-status").innerText()).includes("OLDER")) errors.push("le tutoriel laisse ouvrir un autre dossier sans rien dire");
  await page.getByRole("button", { name: "Show me" }).click();
  await page.locator('[data-guide="file"]').dblclick();
  await guided("analysis", "analysis");
  for (const [index, [key, target]] of [["v", "validate"], ["c", "correct"], ["d", "delete"], ["c", "correct"]].entries()) {
    await page.locator(".inspector-found").waitFor();
    await guided(`decide-${index + 1}`, target);
    if (index === 0) await checkFits("File Inspector");
    if (index === 1) {
      // Cible cachée : le responsable propose de la ramener.
      await page.locator(".window.active").getByRole("button", { name: "Minimize" }).click();
      await page.getByRole("button", { name: "Show me" }).waitFor();
      await shot("guide-lost");
      await page.getByRole("button", { name: "Show me" }).click();
      await page.locator(".window.active .inspector").waitFor();
    }
    await page.keyboard.press(key);
    if (index === 3) break;
    await guided(`next-${index + 1}`, "next");
    await page.keyboard.press("n");
  }
  await guided("upgrades", "upgrades");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  await shot("guide-goodbye");
  await page.keyboard.press("Enter");
  if (await bubble.count()) errors.push("le responsable ne part pas");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const status = await page.locator(".inspector-status").innerText();
  await page.reload({ waitUntil: "networkidle" });
  await start();
  await logIn();
  await page.locator(".active .explorer").waitFor();
  if (await bubble.count()) errors.push("le tutoriel recommence après un rafraîchissement");
  await page.locator("#icon-inspector").dblclick();
  if ((await page.locator(".inspector-status").innerText()) !== status) errors.push("partie perdue après un rafraîchissement");
  // Le premier dossier fini fait remonter d'un niveau dans l'explorateur.
  await shot("folder-done");
  await page.keyboard.press("e");
  await page.locator(".active .explorer").waitFor();
  await shot("explorer-up");
  const { state: climbed } = await save();
  if (climbed.folder !== "C:\\OFFICE\\SHARED\\OLD") errors.push(`après le premier dossier, l'explorateur montre ${climbed.folder}`);
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  if ((await save()).state.fileId !== 5) errors.push("le clavier n'ouvre pas le premier fichier du dossier");
  await page.locator(".inspector-result").waitFor();
  await shot("inspector");
  // Le bureau en service : plusieurs fenêtres et le menu Démarrer.
  await page.locator("#icon-tasks").dblclick();
  await page.locator("#icon-settings").dblclick();
  await page.locator("#start-button").click();
  await shot("open");
  await page.keyboard.press("Escape");
  // MillenniAmp : la musique de fond tourne déjà, et chaque commande agit.
  const music = () => page.evaluate(() => JSON.parse(localStorage.getItem("y2k.music")));
  await page.locator(".tray").getByRole("button", { name: "MillenniAmp" }).click();
  await page.locator(".amp-now", { hasText: "128 kbps" }).waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll(".amp-spectrum i")].some((bar) => bar.offsetHeight > 10));
  await checkFits("MillenniAmp");
  await shot("amp");
  await page.locator(".amp-rows .amp-row").nth(1).dblclick();
  if ((await music()).current !== 1) errors.push("un double-clic ne change pas de morceau");
  await page.locator(".amp-now", { hasText: "Loading" }).waitFor({ state: "detached" });
  await page.getByRole("slider", { name: "Position in the song" }).press("ArrowRight");
  await page.waitForFunction(() => Number(document.querySelector(".amp-seek").value) >= 5).catch(() => errors.push("la position ne bouge pas au clavier"));
  await page.keyboard.press("r");
  if ((await music()).list.length !== 2) errors.push("Rem ne retire pas le morceau");
  await page.keyboard.press("a");
  await shot("amp-add");
  await page.keyboard.press("Enter");
  if ((await music()).list.length !== 3) errors.push("Add ne remet pas le morceau");
  await page.keyboard.press("a");
  await page.locator(".window.active .message-box").waitFor();
  await shot("amp-nothing-to-add");
  await page.keyboard.press("Escape");
  await page.keyboard.press("o");
  await shot("amp-options");
  await page.keyboard.press("Escape");
  await page.locator(".window.active").getByRole("button", { name: "Maximize" }).click();
  await shot("amp-maximized");
  await page.locator(".amp-controls").getByRole("button", { name: "Stop" }).click();
  if ((await music()).status !== "stopped") errors.push("la musique ne s'arrête pas");
  // Le bouton muet est retenu.
  await press("Mute sounds");
  await page.reload({ waitUntil: "networkidle" });
  await start();
  await logIn();
  await press("Unmute sounds");
  // Pour voir les messages sans jouer 50 fichiers, on avance la partie sauvegardée.
  const jump = async (processed, changes = {}) => {
    const { version, state } = await save();
    const upgrades = ["ram", "inspector"];
    const lastDecision = { ...state.lastDecision, fileId: processed };
    const done = Array.from({ length: processed }, (_, index) => index + 1);
    const later = { ...state, phase: "waiting", guide: null, done, fileId: null, folder: "C:", analysisLeftMs: 0, processed, right: processed - 3, upgrades, lastDecision, ...changes };
    await page.evaluate((json) => { localStorage.setItem("y2k.save", json); Storage.prototype.setItem = () => {}; }, JSON.stringify({ version, state: pack(later) }));
    await page.reload({ waitUntil: "networkidle" });
    await start();
    await logIn();
  };
  const processOne = async ({ twice = false } = {}) => {
    await openFromExplorer();
    if ((await save()).state.fileId === null) await page.locator(".inspector").press("n");
    await page.locator(".inspector-actions .suggested").click({ clickCount: twice ? 2 : 1, delay: 20 });
  };
  // Un double-clic sur la décision ne fait pas passer le message qui arrive derrière File Inspector.
  const checkMailInFront = async (name) => {
    await page.locator(".mail").waitFor();
    await page.waitForTimeout(100);
    if (!(await page.locator(".window.active .mail").count())) errors.push(`un double-clic cache le message ${name} en ${width} x ${height}`);
  };
  // Une amélioration devient achetable : elle se signale, et cesse une fois achetée.
  const signals = page.locator(".upgrades .available");
  if (await signals.count()) errors.push("amélioration signalée sans l'argent pour l'acheter");
  await jump(7, { upgrades: [], money: 18 });
  if ((await signals.count()) !== 1) errors.push("amélioration achetable non signalée");
  await page.waitForTimeout(2300);
  await shot("upgrade-available");
  await signals.locator("button").click();
  if (await signals.count()) errors.push("amélioration encore signalée après l'achat");
  // Un petit portable, une fois les barres du navigateur retirées : File Inspector défile au lieu d'être coupé.
  await page.setViewportSize({ width: 1366, height: 625 });
  await page.locator(".window.tall .inspector").waitFor();
  if ((await page.locator(".window.active").evaluate((element) => element.getBoundingClientRect().bottom)) > 625 - 38) errors.push("File Inspector dépasse sur un écran bas");
  await shot("low-screen");
  await page.setViewportSize({ width, height });
  await page.locator(".window.tall").waitFor({ state: "detached" }).catch(() => errors.push(`une fenêtre défile sans raison en ${width} x ${height}`));
  await jump(39);
  await processOne({ twice: true });
  await checkMailInFront("du 40e fichier");
  await shot("budget");
  await page.locator(".mail .push").click();
  await jump(49);
  if (await page.locator(".mail").count()) errors.push("message déjà lu affiché une deuxième fois");
  await processOne({ twice: true });
  await checkMailInFront("du 50e fichier");
  await shot("congratulations");
  await page.locator(".mail .push").click();
  await page.locator(".report").waitFor();
  await shot("report");
  // Le lundi : l'ordinateur redémarre avec un disque D: et AutoExec 2000. Processeur rapide, pour ne pas attendre.
  await press("Come back on Monday");
  await page.locator(".boot").waitFor();
  await shot("boot-monday");
  const change = async (edit) => {
    const { version, state } = await save();
    await page.evaluate((json) => { localStorage.setItem("y2k.save", json); Storage.prototype.setItem = () => {}; }, JSON.stringify({ version, state: pack({ ...state, ...edit(state) }) }));
    await page.reload({ waitUntil: "networkidle" });
    await start();
    await logIn();
  };
  await change(() => ({ upgrades: ["ram", "inspector", "mouse", ...balance.autoexec.upgrades.filter(({ faster }) => faster).map(({ id }) => id)] }));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator(".guide-buttons button").first().waitFor();
  await page.waitForTimeout(100);
  await shot("disk-monday");
  await page.keyboard.press("Enter");
  await guided("drive", "tree");
  await page.locator(".explorer-list .explorer-row").nth(1).dblclick();
  if (!(await page.locator(".explorer-status").innerText()).includes("AutoExec")) errors.push("le tutoriel laisse ouvrir un fichier avant le premier script");
  await page.locator(".guide-buttons button").first().focus();
  await page.keyboard.press("Enter");
  await page.locator(".active .autoexec").waitFor();
  await page.waitForTimeout(100);
  await shot("autoexec-intro");
  await checkFits("AutoExec 2000");
  await page.locator(".guide-buttons button").first().focus();
  await page.keyboard.press("Enter");
  await guided("hole", "blocks");
  const block = (name) => page.locator(".repair-blocks").getByRole("button", { name, exact: true });
  await block("VALIDATE").click();
  await guided("save", "save");
  await page.keyboard.press("s");
  await guided("folder", "folder");
  await page.keyboard.press("Enter");
  await guided("run", "run");
  await page.keyboard.press("r");
  await page.waitForTimeout(1200);
  await shot("autoexec-running-wrong");
  await page.locator(".log", { hasText: "Error: 0 files" }).waitFor({ timeout: 20000 });
  await guided("wrong-block", "blocks");
  if ((await block("VALIDATE").getAttribute("aria-disabled")) !== "true") errors.push("le bloc faux n'est pas grisé");
  await block("CORRECT").focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("s");
  await page.keyboard.press("r");
  await page.waitForTimeout(1700);
  await shot("autoexec-running");
  await page.locator(".log", { hasText: "Finished:" }).waitFor({ timeout: 20000 });
  for (const step of ["works", "fee"]) {
    await page.locator(".guide-buttons button").first().waitFor();
    await page.waitForTimeout(100);
    await shot(`autoexec-${step}`);
    await page.keyboard.press("Enter");
  }
  await guided("farewell", "shop");
  await page.keyboard.press("Enter");
  if (await bubble.count()) errors.push("le responsable ne part pas d'AutoExec 2000");
  // Un script s'achète, se répare à trois trous et se lance sur un autre dossier.
  await change((state) => {
    const repaired = (holes) => ({ ...state.scripts.txt, blocks: Array(holes).fill(0), refused: Array(holes).fill([]) });
    return { money: 5000, upgrades: ["ram", "inspector", "mouse"], scripts: { ...state.scripts, doc: repaired(2), xls: repaired(2), jpg: repaired(2) } };
  });
  await page.locator("#icon-autoexec").dblclick();
  await shot("autoexec-for-sale");
  await page.locator(".autoexec-list button", { hasText: "DUPLICATE" }).click();
  await shot("autoexec-offer");
  await page.keyboard.press("b");
  for (const name of ["DIFFERENT", "ORIGINAL", "DELETE"]) await block(name).click();
  await shot("autoexec-three-blocks");
  await page.keyboard.press("f");
  await page.locator(".folders").waitFor();
  await shot("autoexec-folders");
  await page.locator(".folders button", { hasText: "YACHT" }).click();
  // Les améliorations se suivent à la même place, sans changer de sélection.
  await page.locator(".autoexec-list button", { hasText: "Turbo" }).click();
  await shot("autoexec-upgrade");
  for (let left = balance.autoexec.upgrades.length; left > 1; left--) await page.keyboard.press("b");
  await shot("autoexec-last-upgrade");
  if ((await page.locator(".offer-name").innerText()) !== "Even faster processor") errors.push("les améliorations ne s'enchaînent pas");
  // Des fichiers plantés : leur liste mène à File Inspector.
  const crashed = [60, 175, 400];
  await change((state) => ({ crashed, done: state.done.filter((id) => !crashed.includes(id)), processed: state.processed - state.done.filter((id) => crashed.includes(id)).length, byScripts: state.byScripts - state.done.filter((id) => crashed.includes(id)).length }));
  await page.locator("#icon-autoexec").dblclick();
  await page.locator(".autoexec").press("c");
  await shot("autoexec-crashed");
  await page.locator(".crashed button").first().click();
  await page.locator(".active .inspector-found").waitFor();
  if ((await save()).state.fileId !== 60) errors.push("la liste des fichiers plantés n'ouvre pas le bon fichier");
  await shot("disk-inspector");
  await page.locator(".inspector-actions .suggested").click();
  if ((await save()).state.fileId !== 175) errors.push("le fichier planté suivant ne s'ouvre pas");
  // Les nouveaux problèmes de l'aperçu, sur un vrai fichier de chaque sorte.
  for (const problem of ["formatting", "metadata"]) {
    const { seed, done } = (await save()).state;
    let id = 51;
    while (fileAt(seed, id).problem !== problem || done.includes(id)) id++;
    await change(() => ({ phase: "deciding", analysisLeftMs: 0, fileId: id, crashed: [] }));
    await page.locator("#icon-inspector").dblclick();
    await page.locator(".inspector-found").waitFor();
    await shot(`problem-${problem}`);
  }
  // Le dernier fichier du disque.
  await change((state) => {
    const done = Array.from({ length: 999 }, (_, index) => index + 51);
    return { folder: "D:", phase: "waiting", analysisLeftMs: 0, fileId: null, done, processed: 1049, byScripts: 800, fees: 230, earned: 3400, right: 190, runs: [], crashed: [], lastDecision: { ...state.lastDecision, fileId: 51 } };
  });
  await processOne();
  await page.locator(".mail").waitFor();
  await shot("disk-congratulations");
  await page.locator(".mail .push").click();
  await page.locator(".report").waitFor();
  await shot("disk-report");
  if (!(await page.locator(".report").innerText()).includes("998,950")) errors.push("le bilan du disque ne dit pas 998,950 fichiers restants");
  // Le jeudi : le disque E: et ses ZIP. Tout suit le joueur, et le responsable présente le disque en deux bulles.
  await press("Come back on Thursday");
  await page.locator(".boot").waitFor();
  await shot("boot-thursday");
  await start();
  await guided("delivery", "tree");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  await shot("guide-zip");
  await page.locator(".guide-buttons button").first().focus();
  await page.keyboard.press("Enter");
  if (await bubble.count()) errors.push("le responsable ne part pas du disque E:");
  const { state: thursday } = await save();
  if (thursday.disk !== 2 || thursday.money === 0) errors.push("l'argent ou le disque ne suit pas le joueur");
  // Un ZIP sain, puis un ZIP dont l'en-tête se trompe.
  for (const problem of ["none", "header"]) {
    let id = 1051;
    while (fileAt(thursday.seed, id).extension !== "ZIP" || fileAt(thursday.seed, id).problem !== problem) id++;
    await change(() => ({ phase: "deciding", analysisLeftMs: 0, fileId: id }));
    await page.locator("#icon-inspector").dblclick();
    await page.locator(".inspector-found").waitFor();
    await shot(`zip-${problem}`);
  }
  // Son script s'achète, se répare et traite tout un service.
  await change((state) => ({ phase: "waiting", fileId: null, money: 9999, scripts: Object.fromEntries(balance.autoexec.scripts.filter(({ disk = 1 }) => disk < 2).map(({ id }) => [id, state.scripts[id] ?? { ...state.scripts.duplicates, files: 1, saved: true, blocks: [0, 0, 0] }])), upgrades: ["ram", "inspector", "mouse", ...balance.autoexec.upgrades.filter(({ disk }) => !disk).map(({ id }) => id)] }));
  await page.locator("#icon-autoexec").dblclick();
  await page.locator(".autoexec-list button", { hasText: "ZIP_HEADER" }).click();
  await shot("zip-script-offer");
  await page.keyboard.press("b");
  for (const name of ["HEADER", "VALIDATE", "CORRECT"]) await block(name).nth(name === "CORRECT" ? 1 : 0).click();
  await shot("zip-script-repaired");
  await page.keyboard.press("s");
  await page.keyboard.press("f");
  await shot("zip-folders");
  await page.locator(".folders button", { hasText: /^E:\\ARCHIVES\d/ }).click();
  await page.keyboard.press("r");
  await page.locator(".log", { hasText: ".zip - Corrected" }).waitFor({ timeout: 30000 });
  await shot("zip-running");
  await page.keyboard.press("t");
  await page.locator(".autoexec-list button", { hasText: "Extension cord" }).click();
  await page.keyboard.press("b");
  await shot("zip-upgrade");
  // Le dernier fichier du disque E:.
  await change((state) => {
    const done = Array.from({ length: 2499 }, (_, index) => index + 1051);
    return { folder: "E:", phase: "waiting", analysisLeftMs: 0, fileId: null, done, processed: 3549, byScripts: 2280, fees: 820, earned: 11200, right: 210, runs: [], crashed: [], log: [], lastDecision: { fileId: 1051, action: "validate", right: true, reward: 3 } };
  });
  await processOne();
  await page.locator(".mail").waitFor();
  await shot("zip-congratulations");
  await page.locator(".mail .push").click();
  await page.locator(".report").waitFor();
  await shot("zip-report");
  if (!(await page.locator(".report").innerText()).includes("996,450")) errors.push("le bilan du disque E: ne dit pas 996,450 fichiers restants");
  // Le lundi suivant : le disque F: et ses EXE.
  await press("Come back on Monday");
  await start();
  await guided("shipment", "tree");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  await shot("guide-exe");
  await page.keyboard.press("Enter");
  if (await bubble.count()) errors.push("le responsable ne part pas du disque F:");
  const { state: monday } = await save();
  if (monday.disk !== 3) errors.push("le disque F: ne suit pas le disque E:");
  // Un EXE sain, un dont la signature a expiré, un signé par un inconnu.
  for (const problem of ["none", "expired", "untrusted"]) {
    let id = 3551;
    while (fileAt(monday.seed, id).extension !== "EXE" || fileAt(monday.seed, id).problem !== problem) id++;
    await change(() => ({ phase: "deciding", analysisLeftMs: 0, fileId: id }));
    await page.locator("#icon-inspector").dblclick();
    await page.locator(".inspector-found").waitFor();
    await shot(`exe-${problem}`);
  }
  const before = (list) => list.filter(({ disk = 1 }) => disk < 3).map(({ id }) => id);
  await change((state) => ({
    phase: "waiting", fileId: null, money: 9999,
    scripts: Object.fromEntries(before(balance.autoexec.scripts).map((id) => [id, state.scripts[id]])),
    upgrades: ["ram", "inspector", "mouse", ...before(balance.manualUpgrades), ...before(balance.autoexec.upgrades)],
  }));
  await page.locator("#icon-autoexec").dblclick();
  await page.locator(".autoexec-list button", { hasText: "EXE_SIG" }).click();
  await shot("exe-script-offer");
  await page.keyboard.press("b");
  for (const name of ["TRUSTED LIST", "EXPIRED", "DELETE"]) await block(name).click();
  await shot("exe-script-repaired");
  const visible = await page.locator(".repair-code .hole").nth(2).evaluate((hole) => hole.getBoundingClientRect().bottom <= hole.closest("pre").getBoundingClientRect().bottom);
  if (!visible) errors.push("le dernier bloc posé reste hors du cadre");
  await page.keyboard.press("s");
  await page.keyboard.press("f");
  await page.locator(".folders button", { hasText: /^F:\\DOWNLOADS\d/ }).click();
  await page.keyboard.press("r");
  await page.locator(".log", { hasText: ".exe - Deleted" }).waitFor({ timeout: 30000 });
  await shot("exe-running");
  await page.keyboard.press("t");
  await page.locator(".autoexec-list button", { hasText: "Racing stripes" }).click();
  await page.keyboard.press("b");
  await shot("exe-upgrade");
  // Le dernier fichier d'un dossier : la recherche en ouvre un dans le suivant.
  const folderFiles = filesUnder("F:\\DOWNLOADS\\FREE");
  const last = folderFiles.at(-1);
  await change((state) => {
    const done = folderFiles.slice(0, -1);
    return { folder: "F:\\DOWNLOADS\\FREE", phase: "deciding", analysisLeftMs: 0, fileId: last, done, processed: 3550 + done.length, byScripts: done.length, right: 0, runs: [], crashed: [], log: [], lastDecision: null, upgrades: state.upgrades.filter((id) => id !== "biscuits") };
  });
  await page.locator("#icon-inspector").dblclick();
  await page.locator(".inspector-actions .suggested").click();
  await page.getByText("Searching for another one").waitFor();
  await page.waitForTimeout(1200);
  await shot("search");
  await page.locator(".inspector-found").waitFor();
  const found = (await save()).state;
  if (fileAt(found.seed, found.fileId).path === "F:\\DOWNLOADS\\FREE") errors.push("la recherche ne change pas de dossier");
  await shot("search-found");
  // Le dernier fichier du disque F:.
  await change((state) => {
    const done = Array.from({ length: 4999 }, (_, index) => index + 3551);
    return { folder: "F:", phase: "waiting", analysisLeftMs: 0, searchLeftMs: 0, fileId: null, done, processed: 8549, byScripts: 4790, fees: 2090, earned: 27160, right: 200, runs: [], crashed: [], log: [], lastDecision: { fileId: 3551, action: "validate", right: true, reward: 3 } };
  });
  await processOne();
  await page.locator(".mail").waitFor();
  await shot("exe-congratulations");
  await page.locator(".mail .push").click();
  await page.locator(".report").waitFor();
  await shot("exe-report");
  if (!(await page.locator(".report").innerText()).includes("991,450")) errors.push("le bilan du disque F: ne dit pas 991,450 fichiers restants");
  // Le jeudi : le disque G: et ses DLL.
  await press("Come back on Thursday");
  await start();
  await guided("handover", "tree");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  await shot("guide-dll");
  await page.keyboard.press("Enter");
  if (await bubble.count()) errors.push("le responsable ne part pas du disque G:");
  const { state: withLibraries } = await save();
  if (withLibraries.disk !== 4) errors.push("le disque G: ne suit pas le disque F:");
  for (const problem of ["none", "dependency"]) {
    let id = 8551;
    while (fileAt(withLibraries.seed, id).extension !== "DLL" || fileAt(withLibraries.seed, id).problem !== problem) id++;
    await change(() => ({ phase: "deciding", analysisLeftMs: 0, fileId: id }));
    await page.locator("#icon-inspector").dblclick();
    await page.locator(".inspector-found").waitFor();
    await shot(`dll-${problem}`);
  }
  const owned = (list) => list.filter(({ disk = 1 }) => disk < 4).map(({ id }) => id);
  await change((state) => ({
    phase: "waiting", fileId: null, money: 9999,
    scripts: Object.fromEntries(owned(balance.autoexec.scripts).map((id) => [id, state.scripts[id]])),
    upgrades: ["ram", "inspector", "mouse", ...owned(balance.manualUpgrades), ...owned(balance.autoexec.upgrades)],
  }));
  await page.locator("#icon-autoexec").dblclick();
  await page.locator(".autoexec-list button", { hasText: "DLL_DEP" }).click();
  await shot("dll-script-offer");
  await page.keyboard.press("b");
  await shot("dll-script-bought");
  for (const name of ["NOT FOUND", "0", "CORRECT"]) await block(name).click();
  await shot("dll-script-repaired");
  await page.keyboard.press("s");
  await page.keyboard.press("f");
  await page.locator(".folders button", { hasText: /^G:\\SYSTEM\d/ }).click();
  await page.keyboard.press("r");
  await page.locator(".log", { hasText: ".dll - Corrected" }).waitFor({ timeout: 30000 });
  await shot("dll-running");
  await page.keyboard.press("t");
  await page.locator(".autoexec-list button", { hasText: "Floor wax" }).click();
  await page.keyboard.press("b");
  await shot("dll-upgrade");
  // Le travail à la main paie mieux.
  await change((state) => ({ money: 9999, upgrades: [...state.upgrades, "scooter"].filter((id, index, all) => all.indexOf(id) === index) }));
  await page.locator("#icon-inspector").dblclick();
  await page.getByRole("button", { name: /^Buy Overtime pay/ }).waitFor();
  await shot("dll-overtime");
  for (const [bought, following] of [["Overtime pay", "White gloves"], ["White gloves", "Leather apron"]]) {
    await page.getByRole("button", { name: new RegExp(`^Buy ${bought}`) }).click();
    await page.getByText(following, { exact: true }).waitFor();
  }
  await shot("dll-gloves");
  // Le dernier fichier du disque G:.
  await change(() => {
    const done = Array.from({ length: 9999 }, (_, index) => index + 8551);
    return { folder: "G:", phase: "waiting", analysisLeftMs: 0, searchLeftMs: 0, fileId: null, done, processed: 18549, byScripts: 9760, fees: 5438, earned: 69490, right: 230, runs: [], crashed: [], log: [], lastDecision: { fileId: 8551, action: "validate", right: true, reward: 3 } };
  });
  await processOne();
  await page.locator(".mail").waitFor();
  await shot("dll-congratulations");
  await page.locator(".mail .push").click();
  await page.locator(".report").waitFor();
  await shot("dll-report");
  if (!(await page.locator(".report").innerText()).includes("981,450")) errors.push("le bilan du disque G: ne dit pas 981,450 fichiers restants");
  // Le lundi suivant : le disque H: et ses DAT.
  await press("Come back on Monday");
  await start();
  await guided("crate", "tree");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  await shot("guide-dat");
  await page.keyboard.press("Enter");
  if (await bubble.count()) errors.push("le responsable ne part pas du disque H:");
  const { state: withData } = await save();
  if (withData.disk !== 5) errors.push("le disque H: ne suit pas le disque G:");
  for (const problem of ["none", "misnamed", "empty", "unknown"]) {
    let id = 18551;
    while (fileAt(withData.seed, id).extension !== "DAT" || fileAt(withData.seed, id).problem !== problem) id++;
    await change(() => ({ phase: "deciding", analysisLeftMs: 0, fileId: id }));
    await page.locator("#icon-inspector").dblclick();
    await page.locator(".inspector-found").waitFor();
    await shot(`dat-${problem}`);
  }
  const kept = (list) => list.filter(({ disk = 1 }) => disk < 5).map(({ id }) => id);
  const repaired = (id) => ({ blocks: text.autoexec.scripts[id].blocks.map(() => 0), refused: text.autoexec.scripts[id].blocks.map(() => []), saved: true, files: 1 });
  await change(() => ({
    phase: "waiting", fileId: null, money: 199999,
    scripts: Object.fromEntries(kept(balance.autoexec.scripts).map((id) => [id, repaired(id)])),
    upgrades: ["ram", "inspector", "mouse", ...kept(balance.manualUpgrades), ...kept(balance.autoexec.upgrades)],
  }));
  await page.locator("#icon-autoexec").dblclick();
  await page.locator(".autoexec-list button", { hasText: "DAT_FILE" }).click();
  await shot("dat-script-offer");
  await page.keyboard.press("b");
  await shot("dat-script-bought");
  // Les dix scripts et la prochaine amélioration se voient ensemble, sans défiler.
  const offerShown = await page.evaluate(() => {
    const list = document.querySelector(".autoexec-list").getBoundingClientRect();
    const offer = document.querySelector(".autoexec-list h2 ~ h2 + button").getBoundingClientRect();
    return offer.bottom <= list.bottom;
  });
  if (!offerShown) errors.push(`la prochaine amélioration est hors de la liste en ${width} x ${height}`);
  for (const name of ["DELETE", "KNOWN", "EXTENSION"]) await block(name).click();
  await shot("dat-script-repaired");
  await page.keyboard.press("s");
  await page.keyboard.press("f");
  await page.locator(".folders button", { hasText: /^H:\\UNKNOWN\d/ }).click();
  await page.keyboard.press("r");
  await page.locator(".log", { hasText: ".dat - Renamed to" }).waitFor({ timeout: 30000 });
  await shot("dat-running");
  await page.keyboard.press("t");
  await page.locator(".autoexec-list button", { hasText: "Felt slippers" }).click();
  await page.keyboard.press("b");
  await shot("dat-upgrade");
  await page.locator("#icon-inspector").dblclick();
  for (const [bought, following] of [["Business cards", "Velvet cushion"], ["Velvet cushion", "Foreign accent"], ["Foreign accent", "Wax seal"], ["Wax seal", "Signed photograph"], ["Signed photograph", "Waiting list"], ["Waiting list", "Monocle"], ["Monocle", "Fan club"], ["Fan club", "Office chandelier"], ["Office chandelier", "Butler"], ["Butler", "Marble desk"], ["Marble desk", "Velvet rope"], ["Velvet rope", "Street name"]]) {
    await page.getByRole("button", { name: new RegExp(`^Buy ${bought}`) }).click();
    await page.getByText(following, { exact: true }).waitFor();
    await shot(`dat-hand-${following.toLowerCase().replaceAll(" ", "-")}`);
  }
  // Le dernier fichier du disque H:.
  await change(() => {
    const done = Array.from({ length: 19999 }, (_, index) => index + 18551);
    return { folder: "H:", phase: "waiting", analysisLeftMs: 0, searchLeftMs: 0, fileId: null, done, processed: 38549, byScripts: 19790, fees: 13900, earned: 245000, right: 200, runs: [], crashed: [], log: [], lastDecision: { fileId: 18551, action: "validate", right: true, reward: 3 } };
  });
  await processOne();
  await page.locator(".mail").waitFor();
  await shot("dat-congratulations");
  await page.locator(".mail .push").click();
  await page.locator(".report").waitFor();
  await shot("dat-report");
  if (!(await page.locator(".report").innerText()).includes("961,450")) errors.push("le bilan du disque H: ne dit pas 961,450 fichiers restants");
  // Le jeudi suivant : le disque I: et son stagiaire.
  await press("Come back on Thursday");
  await start();
  await guided("convoy", "tree");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  await shot("guide-intern");
  await page.keyboard.press("Enter");
  if (await bubble.count()) errors.push("le responsable ne part pas du disque I:");
  if ((await save()).state.disk !== 6) errors.push("le disque I: ne suit pas le disque H:");
  const known = (list) => list.filter(({ disk = 1 }) => disk < 6).map(({ id }) => id);
  await change(() => ({
    money: 299999,
    scripts: Object.fromEntries(balance.autoexec.scripts.map(({ id }) => [id, repaired(id)])),
    upgrades: ["ram", "inspector", "mouse", ...known(balance.manualUpgrades), ...known(balance.autoexec.upgrades)],
  }));
  const icons = await page.locator(".desktop-icon").evaluateAll((all) => new Set(all.map((icon) => icon.getBoundingClientRect().left)).size);
  if (icons > 1) errors.push(`les icônes du bureau débordent de leur colonne en ${width} x ${height}`);
  await page.locator("#icon-inspector").dblclick();
  await page.getByText("Kevin can start today").waitFor();
  await shot("intern-card");
  await page.getByRole("button", { name: "Open MillenniChat" }).click();
  await page.locator(".chat-offer").waitFor();
  await shot("intern-offer");
  // Tout au clavier : embaucher, choisir un dossier, l'envoyer, former, arrêter.
  await page.keyboard.press("h");
  await page.locator(".chat-lines", { hasText: "i'm Kevin" }).waitFor();
  await page.keyboard.press("f");
  await page.locator(".chat .folders button").first().waitFor();
  await shot("intern-folders");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await page.keyboard.press("s");
  await page.locator(".chat-contacts", { hasText: "Busy" }).waitFor();
  await checkFits("MillenniChat");
  await page.waitForTimeout(1500);
  await shot("intern-busy");
  await page.keyboard.press("b");
  await page.keyboard.press("b");
  await page.locator(".chat-lesson", { hasText: "Energy drinks" }).waitFor();
  await page.keyboard.press("t");
  await page.keyboard.press("s");
  await page.waitForTimeout(600);
  const given = (await save()).state.interns.first.order?.folder;
  if (given !== "I:\\AQUARIUM") errors.push(`avec son badge, le stagiaire reçoit ${given}, pas un service entier`);
  await shot("intern-department");
  // Le joueur lance ses scripts pendant ce temps.
  await page.locator("#icon-autoexec").dblclick();
  await page.locator(".autoexec-list button", { hasText: "FILE_APPROVAL" }).click();
  await page.keyboard.press("r");
  await page.locator(".log", { hasText: "Validated" }).waitFor();
  await shot("intern-and-player");
  // Toutes ses leçons, puis les améliorations à la main.
  await change(() => ({ money: 999999 }));
  await page.locator("#icon-chat").dblclick();
  for (let lesson = 2; lesson < balance.interns.list[0].upgrades.length; lesson++) await page.keyboard.press("b");
  await page.getByText("has learned everything").waitFor();
  await shot("intern-trained");
  await page.locator("#icon-inspector").dblclick();
  for (const { id } of balance.manualUpgrades.filter(({ disk }) => disk === 6)) {
    const { name } = text.inspector.upgrades.items[id];
    await page.locator(".upgrades li.single", { hasText: name }).waitFor();
    await shot(`intern-hand-${id}`);
    await page.getByRole("button", { name: new RegExp(`^Buy ${name}`) }).click();
  }
  // Le dernier fichier du disque I:.
  await change((state) => {
    const done = Array.from({ length: 39999 }, (_, index) => index + 38551);
    return { folder: "I:", phase: "waiting", analysisLeftMs: 0, searchLeftMs: 0, fileId: null, done, processed: 78549, byScripts: 39790, fees: 21900, earned: 472000, right: 200, runs: [], crashed: [], log: [], interns: { first: { ...state.interns.first, order: null } }, lastDecision: { fileId: 38551, action: "validate", right: true, reward: 3 } };
  });
  await processOne();
  await page.locator(".mail").waitFor();
  await shot("intern-congratulations");
  await page.locator(".mail .push").click();
  await page.locator(".report").waitFor();
  await shot("intern-report");
  if (!(await page.locator(".report").innerText()).includes("921,450")) errors.push("le bilan du disque I: ne dit pas 921,450 fichiers restants");
  // Le lundi suivant : le disque J:, où le stagiaire apprend à choisir ses dossiers.
  await press("Come back on Monday");
  await start();
  await guided("gift", "tree");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  await shot("guide-lesson");
  await page.keyboard.press("Enter");
  if (await bubble.count()) errors.push("le responsable ne part pas du disque J:");
  if ((await save()).state.disk !== 7) errors.push("le disque J: ne suit pas le disque I:");
  await change(() => ({ money: 9999999, upgrades: ["ram", "inspector", "mouse", ...[...balance.manualUpgrades, ...balance.autoexec.upgrades].filter(({ disk = 1 }) => disk < 7).map(({ id }) => id)] }));
  await page.locator("#icon-chat").dblclick();
  await page.locator(".chat-lesson", { hasText: "Initiative" }).waitFor();
  await shot("habit-offer");
  await page.keyboard.press("b");
  await page.locator(".chat-contacts", { hasText: "Looking" }).waitFor();
  await checkFits("MillenniChat");
  await shot("habit-searching");
  // Arrêté, il attend ; un dossier confié, puis arrêté, pareil.
  await page.keyboard.press("t");
  await page.locator(".chat-contacts", { hasText: "waiting" }).waitFor();
  for (const { id } of balance.interns.list[0].upgrades.filter(({ disk }) => disk === 7).slice(1)) {
    await page.locator(".chat-lesson", { hasText: text.chat.upgrades[id].name }).waitFor();
    const box = await page.locator(".chat-training").evaluate((panel) => panel.scrollHeight - panel.clientHeight);
    if (box > 0) errors.push(`la leçon ${id} dépasse de ${box} px en ${width} x ${height}`);
    await page.keyboard.press("b");
  }
  // La dernière leçon le remet à chercher : deux secondes, puis il annonce son dossier.
  await page.locator(".chat-contacts", { hasText: "Busy" }).waitFor();
  await shot("habit-found");
  if ((await save()).state.interns.first.chat.at(-1).kind !== "found") errors.push("le stagiaire n'a pas trouvé son dossier seul");
  // Fenêtre fermée, il continue.
  await page.locator("#icon-inspector").dblclick();
  await shot("habit-card");
  for (const { id } of balance.manualUpgrades.filter(({ disk }) => disk === 7)) {
    const { name } = text.inspector.upgrades.items[id];
    await page.locator(".upgrades li.single", { hasText: name }).waitFor();
    await shot(`habit-hand-${id}`);
    await page.getByRole("button", { name: new RegExp(`^Buy ${name}`) }).click();
  }
  // Le dernier fichier du disque J:.
  await change((state) => {
    const done = Array.from({ length: 74999 }, (_, index) => index + 78551);
    return { folder: "J:", phase: "waiting", analysisLeftMs: 0, searchLeftMs: 0, fileId: null, done, processed: 153549, byScripts: 74790, fees: 39000, earned: 840000, right: 200, runs: [], crashed: [], log: [], interns: { first: { ...state.interns.first, order: null, searchLeftMs: 0 } }, lastDecision: { fileId: 78551, action: "validate", right: true, reward: 3 } };
  });
  await processOne();
  await page.locator(".mail").waitFor();
  await shot("habit-congratulations");
  await page.locator(".mail .push").click();
  await page.locator(".report").waitFor();
  await shot("habit-report");
  if (!(await page.locator(".report").innerText()).includes("846,450")) errors.push("le bilan du disque J: ne dit pas 846,450 fichiers restants");
  // Le mercredi : le disque K: et trois stagiaires de plus.
  await press("Come back on Wednesday");
  await start();
  await guided("ferry", "tree");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  await shot("guide-crew");
  await page.keyboard.press("Enter");
  if (await bubble.count()) errors.push("le responsable ne part pas du disque K:");
  if ((await save()).state.disk !== 8) errors.push("le disque K: ne suit pas le disque J:");
  await page.locator("#icon-messages").dblclick();
  await page.locator(".mail").waitFor();
  await shot("crew-mail");
  // Un stagiaire a pu commencer entre-temps, à l'ancienne vitesse : ils repartent tous de leur recherche.
  await change((state) => ({ money: 9999999, readMail: "recruits", runs: [], interns: Object.fromEntries(Object.entries(state.interns).map(([id, intern]) => [id, { ...intern, order: null, searchLeftMs: 2000 }])), upgrades: ["ram", "inspector", "mouse", ...[...balance.manualUpgrades, ...balance.autoexec.upgrades].filter(({ disk = 1 }) => disk < 8).map(({ id }) => id)] }));
  await page.locator("#icon-chat").dblclick();
  // La messagerie s'ouvre sur le candidat ; une fois embauché, il cherche, et le suivant se présente.
  for (const { id, upgrades } of balance.interns.list.slice(1, 4)) {
    const name = text.chat.names[id];
    await page.locator(".chat-contacts button", { hasText: name }).click();
    await page.locator(".chat-offer", { hasText: name }).waitFor();
    await shot(`crew-offer-${id}`);
    await page.keyboard.press("h");
    await page.locator(".chat-contacts button", { hasText: name }).locator("small", { hasText: "Looking" }).waitFor();
    for (const lesson of upgrades.filter(({ disk = 0 }) => disk < 10)) {
      await page.locator(".chat-lesson", { hasText: text.chat.upgrades[lesson.id].name }).waitFor();
      const box = await page.locator(".chat-training").evaluate((panel) => panel.scrollHeight - panel.clientHeight);
      if (box > 0) errors.push(`la leçon ${lesson.id} dépasse de ${box} px en ${width} x ${height}`);
      if (lesson === upgrades[1]) await shot(`crew-lesson-${id}`);
      await page.keyboard.press("b");
    }
    await page.locator(".chat-contacts button", { hasText: name }).locator("small", { hasText: "Busy" }).waitFor({ timeout: 12000 });
  }
  await checkFits("MillenniChat");
  const listed = await page.locator(".chat-contacts").evaluate((list) => list.scrollHeight - list.clientHeight);
  if (listed > 0) errors.push(`la liste des stagiaires dépasse de ${listed} px en ${width} x ${height}`);
  await page.waitForTimeout(600);
  await shot("crew-at-work");
  const shared = Object.values((await save()).state.interns).flatMap(({ order }) => order?.folder ?? []);
  if (new Set(shared).size !== shared.length) errors.push(`deux stagiaires ont le même dossier : ${shared}`);
  // Plusieurs d'un coup, au clavier : trois stagiaires cochés ont chacun leur dossier, puis trois scripts partent sur un service.
  await change((state) => ({ phase: "waiting", fileId: null, analysisLeftMs: 0, lastDecision: null, right: 0, processed: 153550, byScripts: 0, done: [], crashed: [], runs: [], log: [], interns: Object.fromEntries(Object.entries(state.interns).map(([id, intern]) => [id, { ...intern, order: null, searchLeftMs: 0 }])) }));
  await page.locator("#icon-chat").dblclick();
  await page.getByRole("checkbox").first().focus();
  for (let index = 0; index < 3; index++) {
    await page.keyboard.press("Space");
    await page.keyboard.press("ArrowDown");
  }
  await page.getByRole("button", { name: "Send (3)" }).waitFor();
  await shot("checked-interns");
  await page.keyboard.press("s");
  await page.waitForTimeout(300);
  await shot("checked-interns-sent");
  const sent = Object.values((await save()).state.interns).map(({ order }) => order?.folder);
  if (sent[3] || new Set(sent.slice(0, 3).filter(Boolean)).size !== 3) errors.push(`les stagiaires cochés ne partent pas chacun dans son dossier : ${sent}`);
  await page.locator("#icon-autoexec").dblclick();
  // Sept licences : sept cases, pas une de plus.
  for (const box of await page.getByRole("checkbox", { name: /_v/ }).all()) await box.click({ force: true });
  await shot("checked-scripts-full");
  const ticks = page.locator(".autoexec-list input:checked");
  if ((await ticks.count()) !== 7) errors.push(`${await ticks.count()} scripts cochés au lieu de 7`);
  while (await ticks.count()) await ticks.first().click();
  for (const name of ["DLL_DEP", "ZIP_HEADER", "FILE_APPROVAL"]) await page.getByRole("checkbox", { name: new RegExp(name) }).click();
  await page.keyboard.press("f");
  await shot("checked-scripts-folders");
  await page.locator(".folders .department").last().click();
  await page.getByRole("button", { name: "Run (3)" }).waitFor();
  await shot("checked-scripts");
  const spill = await page.locator(".window.active").evaluate((frame) => Math.max(...[...frame.querySelectorAll(".autoexec-bar, .autoexec-hint, .autoexec-list")].map((box) => box.scrollWidth - box.clientWidth)));
  if (spill > 0) errors.push(`AutoExec 2000 déborde de ${spill} px avec des scripts cochés en ${width} x ${height}`);
  await page.keyboard.press("r");
  await page.waitForTimeout(600);
  await shot("checked-scripts-running");
  const started = (await save()).state.runs.filter(({ intern }) => intern === null).length;
  if (started !== 3) errors.push(`${started} scripts cochés sont partis au lieu de 3`);
  await page.locator("#icon-inspector").dblclick();
  for (const { id } of balance.manualUpgrades.filter(({ disk }) => disk === 8)) {
    const { name } = text.inspector.upgrades.items[id];
    await page.locator(".upgrades li.single", { hasText: name }).waitFor();
    await shot(`crew-hand-${id}`);
    await page.getByRole("button", { name: new RegExp(`^Buy ${name}`) }).click();
  }
  // Le dernier fichier du disque K:.
  await change((state) => {
    const done = Array.from({ length: 124999 }, (_, index) => index + 153551);
    return { folder: "K:", phase: "waiting", analysisLeftMs: 0, searchLeftMs: 0, fileId: null, done, processed: 278549, byScripts: 124700, fees: 76000, earned: 1700000, right: 290, runs: [], crashed: [], log: [], interns: Object.fromEntries(Object.entries(state.interns).map(([id, intern]) => [id, { ...intern, order: null, searchLeftMs: 0 }])), lastDecision: { fileId: 153551, action: "validate", right: true, reward: 3 } };
  });
  await processOne();
  await page.locator(".mail").waitFor();
  await shot("crew-congratulations");
  await page.locator(".mail .push").click();
  await page.locator(".report").waitFor();
  await shot("crew-report");
  if (!(await page.locator(".report").innerText()).includes("721,450")) errors.push("le bilan du disque K: ne dit pas 721,450 fichiers restants");
  // Le jeudi : le disque L: et les trois derniers stagiaires.
  await press("Come back on Thursday");
  await start();
  await guided("hike", "tree");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  await shot("guide-lineup");
  await page.keyboard.press("Enter");
  if (await bubble.count()) errors.push("le responsable ne part pas du disque L:");
  if ((await save()).state.disk !== 9) errors.push("le disque L: ne suit pas le disque K:");
  await page.locator("#icon-messages").dblclick();
  await page.locator(".mail").waitFor();
  await shot("lineup-mail");
  // Un stagiaire a pu commencer entre-temps, à l'ancienne vitesse : ils repartent tous de leur recherche.
  await change((state) => ({ money: 9999999, readMail: "volunteers", runs: [], interns: Object.fromEntries(Object.entries(state.interns).map(([id, intern]) => [id, { ...intern, order: null, searchLeftMs: 2000 }])), upgrades: ["ram", "inspector", "mouse", ...[...balance.manualUpgrades, ...balance.autoexec.upgrades].filter(({ disk = 1 }) => disk < 9).map(({ id }) => id)] }));
  await page.locator("#icon-chat").dblclick();
  // La messagerie s'ouvre sur le candidat ; une fois embauché, il cherche, et le suivant se présente.
  for (const { id, upgrades } of balance.interns.list.slice(4)) {
    const name = text.chat.names[id];
    await page.locator(".chat-contacts button", { hasText: name }).click();
    await page.locator(".chat-offer", { hasText: name }).waitFor();
    await shot(`lineup-offer-${id}`);
    await page.keyboard.press("h");
    await page.locator(".chat-contacts button", { hasText: name }).locator("small", { hasText: "Looking" }).waitFor();
    for (const lesson of upgrades.filter(({ disk = 0 }) => disk < 10)) {
      await page.locator(".chat-lesson", { hasText: text.chat.upgrades[lesson.id].name }).waitFor();
      const box = await page.locator(".chat-training").evaluate((panel) => panel.scrollHeight - panel.clientHeight);
      if (box > 0) errors.push(`la leçon ${lesson.id} dépasse de ${box} px en ${width} x ${height}`);
      if (lesson === upgrades[1]) await shot(`lineup-lesson-${id}`);
      await page.keyboard.press("b");
    }
    await page.locator(".chat-contacts button", { hasText: name }).locator("small", { hasText: "Busy" }).waitFor({ timeout: 20000 });
  }
  await checkFits("MillenniChat");
  const crowded = await page.locator(".chat-contacts").evaluate((list) => list.scrollHeight - list.clientHeight);
  if (crowded > 0) errors.push(`la liste des stagiaires dépasse de ${crowded} px en ${width} x ${height}`);
  await page.waitForTimeout(600);
  await shot("lineup-at-work");
  const taken = Object.values((await save()).state.interns).flatMap(({ order }) => order?.folder ?? []);
  if (new Set(taken).size !== taken.length) errors.push(`deux stagiaires ont le même dossier : ${taken}`);
  await page.locator("#icon-inspector").dblclick();
  for (const { id } of balance.manualUpgrades.filter(({ disk }) => disk === 9)) {
    const { name } = text.inspector.upgrades.items[id];
    await page.locator(".upgrades li.single", { hasText: name }).waitFor();
    await shot(`lineup-hand-${id}`);
    await page.getByRole("button", { name: new RegExp(`^Buy ${name}`) }).click();
  }
  // Le dernier fichier du disque L:.
  await change((state) => {
    const done = Array.from({ length: 224999 }, (_, index) => index + 278551);
    return { folder: "L:", phase: "waiting", analysisLeftMs: 0, searchLeftMs: 0, fileId: null, done, processed: 503549, byScripts: 224500, fees: 160000, earned: 4100000, right: 490, runs: [], crashed: [], log: [], interns: Object.fromEntries(Object.entries(state.interns).map(([id, intern]) => [id, { ...intern, order: null, searchLeftMs: 0 }])), lastDecision: { fileId: 278551, action: "validate", right: true, reward: 3 } };
  });
  await processOne();
  await page.locator(".mail").waitFor();
  await shot("lineup-congratulations");
  await page.locator(".mail .push").click();
  await page.locator(".report").waitFor();
  await shot("lineup-report");
  if (!(await page.locator(".report").innerText()).includes("496,450")) errors.push("le bilan du disque L: ne dit pas 496,450 fichiers restants");
  // Le vendredi : le disque M:, que l'équipe finit, et les fichiers plantés proposés dans File Inspector.
  await press("Come back on Friday");
  await start();
  await guided("moving", "tree");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(100);
  await shot("guide-armchair");
  await page.keyboard.press("Enter");
  if (await bubble.count()) errors.push("le responsable ne part pas du disque M:");
  if ((await save()).state.disk !== 10) errors.push("le disque M: ne suit pas le disque L:");
  await page.locator("#icon-messages").dblclick();
  await page.locator(".mail").waitFor();
  await shot("eve-mail");
  const crashes = filesUnder("M:\\MOLES\\MAPS").slice(10, 13);
  await change((state) => ({ money: 30000000, readMail: "eve", crashed: crashes, runs: [], interns: Object.fromEntries(balance.interns.list.map(({ id, upgrades }) => [id, { ...state.interns[id], upgrades: upgrades.filter(({ disk = 0 }) => disk < 10).map((lesson) => lesson.id), order: null, searchLeftMs: 2000 }])), upgrades: ["ram", "inspector", "mouse", ...[...balance.manualUpgrades, ...balance.autoexec.upgrades].filter(({ disk = 1 }) => disk < 10).map(({ id }) => id)] }));
  await page.locator("#icon-chat").dblclick();
  for (const { id, upgrades } of balance.interns.list) {
    const lesson = upgrades.at(-1);
    await page.locator(".chat-contacts button", { hasText: text.chat.names[id] }).click();
    await page.locator(".chat-lesson", { hasText: text.chat.upgrades[lesson.id].name }).waitFor();
    const box = await page.locator(".chat-training").evaluate((panel) => panel.scrollHeight - panel.clientHeight);
    if (box > 0) errors.push(`la leçon ${lesson.id} dépasse de ${box} px en ${width} x ${height}`);
    await shot(`eve-lesson-${id}`);
    await page.keyboard.press("b");
    await page.locator(".chat-lesson").waitFor({ state: "detached" });
  }
  await page.locator(".chat-contacts small", { hasText: "Busy" }).nth(6).waitFor({ timeout: 20000 });
  await shot("eve-at-work");
  await page.locator("#icon-inspector").dblclick();
  for (const { id } of balance.manualUpgrades.filter(({ disk }) => disk === 10)) {
    const { name } = text.inspector.upgrades.items[id];
    await page.locator(".upgrades li.single", { hasText: name }).waitFor();
    await shot(`eve-hand-${id}`);
    await page.getByRole("button", { name: new RegExp(`^Buy ${name}`) }).click();
  }
  // Sans rien à acheter dans AutoExec 2000, la carte mène aux fichiers plantés, qui s'enchaînent d'un dossier à l'autre.
  await change((state) => ({ money: 0, runs: [], interns: Object.fromEntries(Object.entries(state.interns).map(([id, intern]) => [id, { ...intern, order: null, searchLeftMs: 2000 }])), upgrades: ["ram", "inspector", "mouse", ...[...balance.manualUpgrades, ...balance.autoexec.upgrades].map(({ id }) => id)] }));
  if (!(await page.locator(".window.active .upgrades").count())) await page.locator("#icon-inspector").dblclick();
  await page.locator(".upgrades li", { hasText: "Scripts crashed on" }).waitFor();
  await checkFits("File Inspector, fichiers plantés");
  await shot("eve-crashed");
  await page.getByRole("button", { name: "Process Crashed files" }).click();
  await page.locator(".inspector-file", { hasText: "M:\\MOLES\\MAPS" }).waitFor();
  await page.locator(".inspector-found").waitFor();
  const opened = (await save()).state.fileId;
  if (!crashes.includes(opened)) errors.push(`la carte ouvre ${opened} au lieu d'un fichier planté`);
  await page.locator(".inspector-actions .suggested").click();
  await page.waitForTimeout(200);
  if (!crashes.includes((await save()).state.fileId)) errors.push("le fichier planté suivant ne s'ouvre pas");
  // Le dernier fichier du disque M:, et du jeu pour l'instant.
  await change((state) => {
    const done = Array.from({ length: 496399 }, (_, index) => index + 503551);
    return { folder: "M:", phase: "waiting", analysisLeftMs: 0, searchLeftMs: 0, fileId: null, done, processed: 999949, byScripts: 495300, fees: 760000, earned: 10400000, right: 1088, runs: [], crashed: [], log: [], interns: Object.fromEntries(Object.entries(state.interns).map(([id, intern]) => [id, { ...intern, order: null, searchLeftMs: 0 }])), lastDecision: { fileId: 503551, action: "validate", right: true, reward: 3 } };
  });
  await processOne();
  await page.locator(".mail").waitFor();
  await shot("eve-congratulations");
  await page.locator(".mail .push").click();
  await page.locator(".report").waitFor();
  await shot("eve-report");
  if (!/^50 files remaining/m.test(await page.locator(".report").innerText())) errors.push("le bilan du disque M: ne dit pas 50 fichiers restants");
  // Recommencer : confirmation, redémarrage, accueil, qui se passe en un clic.
  await press("Start over");
  await shot("start-over");
  await page.locator(".message-buttons button").first().click();
  await start();
  await press("Skip training");
  if (await bubble.count()) errors.push("« Skip training » ne passe pas le tutoriel");
  if ((await save()).state.processed !== 0) errors.push("la partie n'est pas repartie de zéro");
  // Recommencer depuis l'écran de connexion : rien ne s'efface avant la confirmation, puis la connexion se redemande.
  const saved = () => page.evaluate(() => localStorage.getItem("y2k.save"));
  await page.reload({ waitUntil: "networkidle" });
  await start();
  await press("Settings");
  await press("Start over...");
  if (!(await saved())) errors.push("connexion : la partie s'efface avant la confirmation");
  await press("Start over");
  await start();
  // La nouvelle partie est déjà gardée, pour qu'un autre onglet ouvert la reprenne.
  const { state: erased } = await save();
  if (erased.processed !== 0 || erased.guide !== "welcome") errors.push("connexion : la partie n'est pas effacée");
  await logIn();
  await page.locator(".guide-buttons button").first().waitFor();
  };
  // Une étape bloquée : la capture montre où, et les autres tailles continuent.
  await play().catch(async (error) => {
    errors.push(`${width} x ${height} : ${error.message}\n${error.stack.match(/shots\.mjs:\d+/)}`);
    await shot("failure");
  });
  await page.close();
}));
await phones;
await refusing;
await browser.close();
await server.close();
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("Captures dans build/shots, aucune erreur dans la console.");
process.exit(0);
