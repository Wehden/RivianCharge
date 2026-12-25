// Builds docs/privacy/index.html from docs/PRIVACY_POLICY.md (the single
// source of truth) so it can be hosted as a static page, e.g. GitHub Pages
// serving the /docs folder. Usage:
//   node scripts/build-privacy.mjs           build, warn about placeholders
//   node scripts/build-privacy.mjs --strict  build, fail if placeholders remain
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { marked } from "marked";

const SRC = new URL("../docs/PRIVACY_POLICY.md", import.meta.url);
const OUT_DIR = new URL("../docs/privacy/", import.meta.url);
const OUT = new URL("index.html", OUT_DIR);
const LANDING = new URL("../docs/index.html", import.meta.url);
const strict = process.argv.includes("--strict");

let md = readFileSync(SRC, "utf8");
// Drop the "draft" banner (a blockquote right after the title) from the public page.
md = md.replace(/^> \*\*Draft[\s\S]*?\n\n/m, "");
md = md.replace(/^# Privacy Policy \(DRAFT\)/m, "# Privacy Policy");

// Placeholders look like [App name] / [support email] - but not markdown links "[x](y)".
const placeholders = [...md.matchAll(/\[([^\]\n]+)\](?!\()/g)].map((m) => m[0]);
if (placeholders.length) {
  const list = [...new Set(placeholders)].join(", ");
  const msg = `Unfilled placeholders in docs/PRIVACY_POLICY.md: ${list}`;
  if (strict) {
    console.error(msg);
    process.exit(1);
  }
  console.warn(`WARNING: ${msg}\n  Fill these in before publishing the page.`);
}

const body = marked.parse(md, { gfm: true });
const title = (md.match(/^# (.+)$/m) ?? [, "Privacy Policy"])[1];

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} - ChargeTrail</title>
<style>
  :root { color-scheme: light dark; --fg:#1b1f1e; --bg:#fff; --muted:#5b6561; --line:#dfe4e2; --accent:#0b3b36; }
  @media (prefers-color-scheme: dark) { :root { --fg:#e8eceb; --bg:#101413; --muted:#9aa6a1; --line:#2c3633; --accent:#7ad1c3; } }
  body { margin:0; background:var(--bg); color:var(--fg); font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; }
  main { max-width:760px; margin:0 auto; padding:32px 20px 64px; }
  h1 { font-size:2rem; line-height:1.2; margin:0 0 .5rem; }
  h2 { font-size:1.25rem; margin:2rem 0 .5rem; padding-top:.5rem; border-top:1px solid var(--line); }
  a { color:var(--accent); }
  table { border-collapse:collapse; width:100%; margin:1rem 0; font-size:.92rem; }
  th, td { border:1px solid var(--line); padding:8px 10px; text-align:left; vertical-align:top; }
  th { background:rgba(127,127,127,.12); }
  code { background:rgba(127,127,127,.15); padding:1px 5px; border-radius:4px; }
  @media (max-width:560px) { table { display:block; overflow-x:auto; } }
</style>
</head>
<body>
<main>
${body}
</main>
</body>
</html>
`;
mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(OUT, html);
// So the site root (https://<user>.github.io/<repo>/) lands on the policy.
writeFileSync(
  LANDING,
  '<!DOCTYPE html>\n<meta charset="utf-8">\n<meta http-equiv="refresh" content="0; url=privacy/">\n<link rel="canonical" href="privacy/">\n<title>ChargeTrail</title>\n<a href="privacy/">Privacy policy</a>\n'
);
console.log("Wrote docs/privacy/index.html and docs/index.html");
