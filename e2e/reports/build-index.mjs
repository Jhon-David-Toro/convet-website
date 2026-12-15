// Builds the index of every published report from the meta.json files of the gh-pages checkout.
//   node e2e/reports/build-index.mjs <pagesDir>
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { badge, esc, shell } from "./page.mjs";

/**
 * Reads the meta.json of every folder under `parent`.
 *
 * @param root Checkout of the gh-pages branch.
 * @param parent `runs` or `latest`.
 * @returns List of `{ folder, meta }`.
 */
function readMetas(root, parent) {
  const base = join(root, parent);
  if (!existsSync(base)) return [];
  return readdirSync(base)
    .filter((folder) => existsSync(join(base, folder, "meta.json")))
    .map((folder) => ({ folder, meta: JSON.parse(readFileSync(join(base, folder, "meta.json"), "utf8")) }));
}

const formatDate = (iso) => new Date(iso).toISOString().replace("T", " ").slice(0, 16) + " UTC";

function latestCard({ folder, meta }) {
  return `<a class="card" href="latest/${esc(folder)}/"><div class="t">${esc(meta.branch)}</div><div class="s">${badge(meta)} · ${meta.passed} passed · ${meta.failed} failed</div><div class="s">${formatDate(meta.date)}</div></a>`;
}

function runRow({ folder, meta }) {
  return `<tr><td><a href="runs/${esc(folder)}/">#${esc(meta.run)}</a></td><td>${esc(meta.branch)}</td><td><code>${esc(meta.sha)}</code></td><td>${badge(meta)}</td><td>${meta.passed} / ${meta.failed} / ${meta.skipped}</td><td>${formatDate(meta.date)}</td></tr>`;
}

const root = process.argv[2] ?? ".";
const latest = readMetas(root, "latest").sort((a, b) => b.meta.date.localeCompare(a.meta.date));
const runs = readMetas(root, "runs").sort((a, b) => b.meta.run - a.meta.run);
const body = `<h2>Latest by branch</h2><div class="grid">${latest.map(latestCard).join("") || "<p>No reports yet.</p>"}</div>
<h2>All runs</h2><table><thead><tr><th>Run</th><th>Branch</th><th>Commit</th><th>Status</th><th>Passed / failed / skipped</th><th>Date</th></tr></thead><tbody>${runs.map(runRow).join("")}</tbody></table>`;
writeFileSync(join(root, "index.html"), shell({ title: "E2E reports", subtitle: "Playwright + Cucumber test results, with videos and screenshots", body }));
console.log(`index: ${latest.length} branches, ${runs.length} runs`);
