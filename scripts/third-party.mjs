// Regenerates docs/THIRD-PARTY.txt from the locked Rust dependency graph.
// Run after changing Cargo dependencies: node scripts/third-party.mjs
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const meta = JSON.parse(execFileSync("cargo", [
  "metadata", "--format-version", "1", "--locked",
  "--manifest-path", join(root, "src-tauri/Cargo.toml"),
  "--filter-platform", "aarch64-apple-darwin",
], { encoding: "utf8", maxBuffer: 1 << 28 }));

const packages = new Map(meta.packages.map(p => [p.id, p]));
const crates = meta.resolve.nodes
  .map(n => packages.get(n.id))
  .filter(p => p.source) // skip the app itself
  .sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version, undefined, { numeric: true }));

const LICENSE_FILE = /^(licen[sc]e|copying|notice)/i;
const texts = new Map(); // license text → crates that ship it
for (const p of crates) {
  const dir = dirname(p.manifest_path);
  const files = p.license_file ? [p.license_file] : readdirSync(dir).filter(f => LICENSE_FILE.test(f)).sort();
  for (const file of files) {
    let text;
    try { text = readFileSync(join(dir, file), "utf8").trim(); } catch { continue; }
    if (!texts.has(text)) texts.set(text, []);
    texts.get(text).push(`${p.name} ${p.version}`);
  }
}

const out = [
  `YUME ${version} — third-party notices`,
  "Weather and city data: https://open-meteo.com/ and https://www.geonames.org/ (https://creativecommons.org/licenses/by/4.0/). YUME calculates conditions and alerts.",
  "@tauri-apps/api, @tauri-apps/plugin-autostart — see docs/TAURI-MIT.txt",
  "Rust dependencies for aarch64-apple-darwin, including build dependencies. Crate sources and licenses are linked below.",
  ...crates.map(p => `${p.name} ${p.version} — ${p.license ?? "see license file"} — https://crates.io/crates/${p.name}/${p.version}`),
  ...[...texts].flatMap(([text, owners]) => ["", owners.join(", "), "", text]),
  "",
  "kuromoji 0.1.2 and its IPADIC dictionary (used at build time to generate Hangul readings in src/phrases)",
  "",
  readFileSync(join(root, "node_modules/kuromoji/NOTICE.md"), "utf8").trim(),
];
writeFileSync(join(root, "docs/THIRD-PARTY.txt"), out.join("\n") + "\n");
console.log(`${crates.length} crates, ${texts.size} distinct license texts`);
