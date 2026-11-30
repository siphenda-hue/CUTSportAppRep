import { spawnSync } from "node:child_process";

function runAudit(label, args) {
  const result = spawnSync("npm", args, {
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
  });
  if (result.error) throw result.error;

  let report;
  try {
    report = JSON.parse(result.stdout || "{}");
  } catch {
    console.error(result.stderr || result.stdout || "No npm audit output was returned.");
    throw new Error("Could not parse the npm audit JSON report for " + label + ".");
  }

  const counts = report.metadata?.vulnerabilities ?? {};
  console.log("\nDependency audit — " + label);
  console.log("Severity counts: " + JSON.stringify(counts));

  for (const [name, item] of Object.entries(report.vulnerabilities ?? {})) {
    const advisories = (item.via ?? [])
      .filter((entry) => typeof entry === "object")
      .map((entry) => (entry.title || "Advisory") + (entry.url ? " — " + entry.url : ""));
    console.log(
      "- " + item.severity.toUpperCase() + " " + name +
      " | range: " + (item.range || "unknown") +
      " | direct: " + Boolean(item.isDirect) +
      " | fix: " + JSON.stringify(item.fixAvailable ?? null)
    );
    for (const advisory of advisories) console.log("  " + advisory);
  }
  if (result.status && result.status !== 0) {
    console.log("npm audit returned exit code " + result.status + "; this reporting step is non-blocking.");
  }
}

runAudit("full dependency tree", ["audit", "--json"]);
runAudit("production dependencies only", ["audit", "--omit=dev", "--json"]);
console.log("\nDependency audit report completed. Findings are informational until remediation is verified.");
