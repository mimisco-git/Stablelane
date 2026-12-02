// Fails if any language file differs from English in keys, {placeholders} or <tags>,
// or if the code uses a translation key that English doesn't define.
import { readFileSync, readdirSync } from "node:fs";

const dir = new URL("../messages/", import.meta.url);
const flatten = (o, p = "") =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === "object" ? flatten(v, `${p}${k}.`) : [[`${p}${k}`, v]]));
const placeholders = (s) => [...new Set([...s.replace(/\{\w+, plural,[\s\S]*\}\}?$/, (m) => m.match(/^\{(\w+)/)[0] + "}").matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort().join(",");
const tags = (s) => [...s.matchAll(/<(\w+)>/g)].map((m) => m[1]).sort().join(",");

const en = new Map(flatten(JSON.parse(readFileSync(new URL("en.json", dir)))));
const problems = [];
for (const file of readdirSync(dir).filter((f) => f.endsWith(".json") && f !== "en.json")) {
  const other = new Map(flatten(JSON.parse(readFileSync(new URL(file, dir)))));
  for (const [k, v] of en) {
    if (!other.has(k)) { problems.push(`${file}: missing ${k}`); continue; }
    const o = other.get(k);
    if (placeholders(o) !== placeholders(v)) problems.push(`${file}: ${k} placeholders {${placeholders(o)}} ≠ English {${placeholders(v)}}`);
    if (tags(o) !== tags(v)) problems.push(`${file}: ${k} tags <${tags(o)}> ≠ English <${tags(v)}>`);
  }
  for (const k of other.keys()) if (!en.has(k)) problems.push(`${file}: extra key ${k}`);
}

// Keys used in code: useTranslations("ns") bound to a variable, then var("key") / var.rich("key").
const src = ["components/client/client-ui.tsx", "components/client-payment-view.tsx", "components/invoice-status-view.tsx",
  "components/client-portal-view.tsx", "components/client/escrow-review.tsx", "components/client/language-switcher.tsx"];
for (const f of src) {
  const code = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
  // Split into top-level functions so each `const t = useTranslations(...)` maps to its own scope.
  for (const chunk of code.split(/\n(?=(?:export )?(?:async )?function )/)) {
    const ns = Object.fromEntries([...chunk.matchAll(/const (\w+) = useTranslations\("([^"]+)"\)/g)].map((m) => [m[1], m[2]]));
    for (const [v, n] of Object.entries(ns)) {
      for (const m of chunk.matchAll(new RegExp(`\\b${v}(?:\\.rich)?\\(\\s*"([^"]+)"`, "g"))) {
        if (!en.has(`${n}.${m[1]}`)) problems.push(`${f}: uses missing key ${n}.${m[1]}`);
      }
    }
  }
}
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`i18n ok: ${en.size} keys × ${readdirSync(dir).filter((f) => f.endsWith(".json")).length} languages`);
