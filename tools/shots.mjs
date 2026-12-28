// Captures du build, et échec si la console signale une erreur : npm run build && npm run shots
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
import { preview } from "vite";

const SIZES = [[1920, 1080], [1366, 768], [1280, 720]];
const server = await preview({ preview: { port: 4173, strictPort: false } });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
  args: ["--no-sandbox"],
  ignoreDefaultArgs: ["--hide-scrollbars"],
});
const errors = [];
mkdirSync("build/shots", { recursive: true });
// Une page par taille, chacune avec son propre stockage, toutes en même temps.
await Promise.all(SIZES.map(async ([width, height]) => {
  const page = await browser.newPage({ viewport: { width, height } });
  page.setDefaultTimeout(8000);
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  const shot = (name) => page.screenshot({ path: `build/shots/${width}x${height}-${name}.png` });
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem("y2k.save")));
  const start = () => page.locator(".boot").click();
  const press = (name) => page.getByRole("button", { name, exact: true }).click();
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
    if (bottom > height - 38) errors.push(`${name} dépasse de l'écran en ${width} x ${height}`);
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
  await press("Unmute sounds");
  // Pour voir les messages sans jouer 50 fichiers, on avance la partie sauvegardée.
  const jump = async (processed, changes = {}) => {
    const { version, state } = await save();
    const upgrades = ["ram", "inspector"];
    const lastDecision = { ...state.lastDecision, fileId: processed };
    const done = Array.from({ length: processed }, (_, index) => index + 1);
    const later = { ...state, phase: "waiting", guide: null, done, fileId: null, folder: "C:", analysisLeftMs: 0, processed, right: processed - 3, upgrades, lastDecision, ...changes };
    await page.evaluate((json) => localStorage.setItem("y2k.save", json), JSON.stringify({ version, state: later }));
    await page.reload({ waitUntil: "networkidle" });
    await start();
  };
  const processOne = async () => {
    await openFromExplorer();
    if ((await save()).state.fileId === null) await page.locator(".inspector").press("n");
    await page.locator(".inspector-actions .suggested").click();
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
  await jump(39);
  await processOne();
  await page.locator(".mail").waitFor();
  await shot("budget");
  await page.locator(".mail .push").click();
  await jump(49);
  if (await page.locator(".mail").count()) errors.push("message déjà lu affiché une deuxième fois");
  await processOne();
  await page.locator(".mail").waitFor();
  await shot("congratulations");
  await page.locator(".mail .push").click();
  await page.locator(".report").waitFor();
  await shot("report");
  // Recommencer : confirmation, redémarrage, accueil, qui se passe en un clic.
  await press("Start over");
  await shot("start-over");
  await page.locator(".message-buttons button").first().click();
  await start();
  await press("Skip training");
  if (await bubble.count()) errors.push("« Skip training » ne passe pas le tutoriel");
  if ((await save()).state.processed !== 0) errors.push("la partie n'est pas repartie de zéro");
  await page.close();
}));
await browser.close();
await server.close();
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("Captures dans build/shots, aucune erreur dans la console.");
process.exit(0);
