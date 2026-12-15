// Builds the landing page and meta.json of one run from cucumber-report/report.json.
//   node e2e/reports/summarize.mjs <outputDir>
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { badge, esc, shell } from "./page.mjs";

const FAILED = ["failed"];
const SKIPPED = ["skipped", "pending", "undefined", "ambiguous"];

/**
 * Status of one Gherkin scenario from the statuses of its steps.
 *
 * @param scenario Cucumber JSON scenario.
 * @returns `failed`, `skipped` or `passed`.
 */
function scenarioStatus(scenario) {
  const statuses = (scenario.steps ?? []).map((step) => step.result?.status);
  if (statuses.some((status) => FAILED.includes(status))) return "failed";
  return statuses.some((status) => SKIPPED.includes(status)) ? "skipped" : "passed";
}

/**
 * Counts scenarios by status in the Cucumber JSON report.
 *
 * @param reportPath Path of report.json.
 * @returns Totals.
 */
function countScenarios(reportPath) {
  const counts = { passed: 0, failed: 0, skipped: 0 };
  if (!existsSync(reportPath)) return counts;
  for (const feature of JSON.parse(readFileSync(reportPath, "utf8"))) {
    for (const scenario of feature.elements ?? []) counts[scenarioStatus(scenario)] += 1;
  }
  return counts;
}

function runMeta(counts) {
  const { GITHUB_RUN_NUMBER, GITHUB_SHA = "", GITHUB_HEAD_REF, GITHUB_REF_NAME, GITHUB_EVENT_NAME, GITHUB_RUN_ID, GITHUB_REPOSITORY } = process.env;
  return {
    run: Number(GITHUB_RUN_NUMBER ?? 0), branch: GITHUB_HEAD_REF || GITHUB_REF_NAME || "local", sha: GITHUB_SHA.slice(0, 7),
    event: GITHUB_EVENT_NAME ?? "local", date: new Date().toISOString(), actionUrl: GITHUB_RUN_ID ? `https://github.com/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}` : "", ...counts,
  };
}

const stat = (value, label, tone) => `<div class="card"><div class="stat ${tone}">${value}<small>${label}</small></div></div>`;

function runPage(meta) {
  const links = [["playwright/", "Playwright report", "Videos, a screenshot per step, traces of failures"], ["cucumber/", "Cucumber report", "Gherkin features and scenarios"]]
    .map(([href, title, text]) => `<a class="card" href="${href}"><div class="t">${title} →</div><div class="s">${text}</div></a>`).join("");
  const action = meta.actionUrl ? `<a class="card" href="${esc(meta.actionUrl)}"><div class="t">GitHub Actions run →</div><div class="s">Logs and artifacts</div></a>` : "";
  return shell({
    title: `E2E run #${meta.run}`,
    subtitle: `Branch <b>${esc(meta.branch)}</b> · commit <code>${esc(meta.sha)}</code> · ${badge(meta)}`,
    body: `<h2>Result</h2><div class="grid">${stat(meta.passed, "passed", "ok")}${stat(meta.failed, "failed", meta.failed ? "bad" : "")}${stat(meta.skipped, "skipped", "warn")}</div>
<h2>Reports</h2><div class="grid">${links}${action}</div>`,
  });
}

const outputDir = process.argv[2] ?? "site";
const meta = runMeta(countScenarios("cucumber-report/report.json"));
writeFileSync(join(outputDir, "meta.json"), JSON.stringify(meta, null, 2));
writeFileSync(join(outputDir, "index.html"), runPage(meta));
console.log(`run #${meta.run}: ${meta.passed} passed, ${meta.failed} failed, ${meta.skipped} skipped`);
