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
  // L'accueil arrive tout seul, puis mène à l'explorateur, qui mène au premier fichier.
  await page.locator(".mail").waitFor();
  await shot("assignment");
  await page.locator(".mail .push").click();
  await page.locator(".explorer").waitFor();
  await shot("explorer");
  await checkFits("MillenniOS Explorer");
  await openFromExplorer();
  await page.locator(".inspector-result").waitFor();
  await shot("inspector");
  await checkFits("File Inspector");
  await page.locator(".inspector-actions button").first().click();
  const status = await page.locator(".inspector-status").innerText();
  await page.reload({ waitUntil: "networkidle" });
  await start();
  if ((await page.locator(".inspector-status").innerText()) !== status) errors.push("partie perdue après un rafraîchissement");
  // Au clavier : finir le premier dossier fait remonter d'un niveau dans l'explorateur.
  for (const key of ["n", "n"]) {
    await page.locator(".inspector").press(key);
    await page.locator(".inspector-analysis .inspector-result").waitFor();
    await page.keyboard.press("v");
  }
  await shot("folder-done");
  await page.keyboard.press("e");
  await page.locator(".active .explorer").waitFor();
  await shot("explorer-up");
  const { state: climbed } = await save();
  if (climbed.folder !== "C:\\OFFICE\\SHARED\\OLD") errors.push(`après le premier dossier, l'explorateur montre ${climbed.folder}`);
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  if ((await save()).state.fileId !== 4) errors.push("le clavier n'ouvre pas le premier fichier du dossier");
  // Le bureau en service : plusieurs fenêtres et le menu Démarrer.
  await page.locator("#icon-tasks").dblclick();
  await page.locator("#icon-settings").dblclick();
  await page.locator("#start-button").click();
  await shot("open");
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
    const later = { ...state, phase: "waiting", done, fileId: null, folder: "C:", analysisLeftMs: 0, processed, right: processed - 3, upgrades, lastDecision, ...changes };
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
  // Recommencer : confirmation, redémarrage, accueil.
  await press("Start over");
  await shot("start-over");
  await page.locator(".message-buttons button").first().click();
  await start();
  await page.locator(".mail").waitFor();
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
