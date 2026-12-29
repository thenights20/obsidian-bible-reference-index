// The distributed main.js is the canonical runtime until src/ is reconciled.
// Never regenerate it from the older TypeScript tree.
import { readFile, mkdir, copyFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { Script } from "node:vm";
const files = ["main.js", "manifest.json", "styles.css"];
const contents = Object.fromEntries(await Promise.all(files.map(async name => [name, await readFile(name)])));
const manifest = JSON.parse(contents["manifest.json"]);
if (manifest.id !== "bible-reference-index" || manifest.isDesktopOnly !== false ||
    !/^\d+\.\d+\.\d+(?:-beta\.\d+)?$/.test(manifest.version)) throw Error("Manifest inválido");
const runtime = contents["main.js"].toString("utf8");
new Script(runtime, { filename: "main.js" });
for (const feature of ["IndiceNightsPlugin", "ContextoBiblicoView", "IndiceNightsLibraryView", "importEpubToVault", "SourceTranscriptService", "RemoteDriveTranscriptService", "updateTestVersion", "registerIndiceNightsBasesView", "searchNoteContents"]) {
  if (!runtime.includes(feature)) throw Error("Runtime incompleto: " + feature);
}
if (!contents["styles.css"].toString("utf8").includes(".bri-root")) throw Error("CSS inválido");
await mkdir("dist", { recursive: true });
const checksums = [];
for (const name of files) {
  await copyFile(name, "dist/" + name);
  checksums.push(createHash("sha256").update(contents[name]).digest("hex") + "  " + name);
}
await writeFile("dist/SHA256SUMS.txt", checksums.join("\n") + "\n");
console.log("Runtime compilado pelo parser V8 e empacotado:", manifest.version, "(dist/)");
