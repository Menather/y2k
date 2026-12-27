// Captures du build, et échec si la console signale une erreur : npm run build && npm run shots
import { mkdirSync } from "node:fs";
import { chromium } from "playwright-core";
import { preview } from "vite";

const SIZES = [[1920, 1080], [1366, 768], [1280, 720]];
const server = await preview({ preview: { port: 4173, strictPort: false } });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
  args: ["--no-sandbox"],
});
const errors = [];
mkdirSync("build/shots", { recursive: true });
for (const [width, height] of SIZES) {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(server.resolvedUrls.local[0], { waitUntil: "networkidle" });
  if ((await page.locator("#root > *").count()) === 0) errors.push(`page vide en ${width} x ${height}`);
  await page.screenshot({ path: `build/shots/${width}x${height}.png` });
  // Le même bureau en service : deux fenêtres et le menu Démarrer.
  await page.locator("#icon-explorer").dblclick();
  await page.locator("#icon-about").dblclick();
  await page.locator("#start-button").click();
  await page.screenshot({ path: `build/shots/${width}x${height}-open.png` });
  // File Inspector : l'analyse finie, puis la réponse, retrouvée après un rafraîchissement.
  await page.reload({ waitUntil: "networkidle" });
  await page.locator("#icon-inspector").dblclick();
  await page.locator(".inspector-result").waitFor();
  await page.screenshot({ path: `build/shots/${width}x${height}-inspector.png` });
  await page.locator(".inspector-actions button").first().click();
  const status = await page.locator(".inspector-status").innerText();
  await page.reload({ waitUntil: "networkidle" });
  await page.locator("#icon-inspector").dblclick();
  if ((await page.locator(".inspector-status").innerText()) !== status) errors.push("partie perdue après un rafraîchissement");
  await page.screenshot({ path: `build/shots/${width}x${height}-resumed.png` });
  await page.close();
}
await browser.close();
await server.close();
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("Captures dans build/shots, aucune erreur dans la console.");
process.exit(0);
