import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const dist = resolve(root, "dist");
const manifest = JSON.parse(readFileSync(resolve(dist, "manifest.json"), "utf8"));
const artifacts = resolve(root, "artifacts");
const archive = resolve(artifacts, `spaces-sidebar-${manifest.version}-unsigned.zip`);
const sourceArchive = resolve(artifacts, `spaces-sidebar-${manifest.version}-source.zip`);
const releaseId = "spaces-sidebar@evolutivo.xyz";
const releaseDir = resolve(artifacts, ".release-package");
const sourceDir = resolve(artifacts, ".release-source");
const sourceFiles = [
  "README.md", "index.html", "manifest.json", "package.json", "package-lock.json",
  "public", "src", "scripts", "tsconfig.app.json", "tsconfig.json", "tsconfig.node.json", "vite.config.ts"
];

if (!manifest.browser_specific_settings?.gecko?.id) {
  throw new Error("A extensão precisa de um ID fixo antes do empacotamento.");
}

mkdirSync(artifacts, { recursive: true });
rmSync(releaseDir, { recursive: true, force: true });
rmSync(sourceDir, { recursive: true, force: true });
cpSync(dist, releaseDir, { recursive: true });
mkdirSync(sourceDir, { recursive: true });
for (const file of sourceFiles) cpSync(resolve(root, file), resolve(sourceDir, file), { recursive: true });
manifest.browser_specific_settings.gecko.id = releaseId;
const releaseManifest = JSON.stringify(manifest, null, 2) + "\n";
writeFileSync(resolve(releaseDir, "manifest.json"), releaseManifest);
writeFileSync(resolve(sourceDir, "manifest.json"), releaseManifest);
rmSync(archive, { force: true });
rmSync(sourceArchive, { force: true });
execFileSync("zip", ["-q", "-r", archive, "."], { cwd: releaseDir });
execFileSync("zip", ["-q", "-r", sourceArchive, "."], { cwd: sourceDir });
rmSync(releaseDir, { recursive: true, force: true });
rmSync(sourceDir, { recursive: true, force: true });
console.log(archive);
console.log(sourceArchive);
