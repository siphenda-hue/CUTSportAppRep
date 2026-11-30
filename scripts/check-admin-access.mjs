import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
const supabaseClient = readFileSync(new URL("../src/lib/supabase.js", import.meta.url), "utf8");
const envExample = readFileSync(new URL("../.env.example", import.meta.url), "utf8");

function component(name) {
  const start = app.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `Missing component: ${name}`);
  const end = app.indexOf("\nfunction ", start + 10);
  return app.slice(start, end === -1 ? app.length : end);
}

const dashboard = component("AdminDashboard");
for (const role of ["sport_admin", "super_admin", "coach", "team_manager", "shop_admin"]) {
  assert.ok(dashboard.includes(`roles.includes("${role}")`) || dashboard.includes(`"${role}"`), `Dashboard role missing: ${role}`);
}
assert.match(dashboard, /const allowed=sportAdmin\|\|coach\|\|shopAdmin\|\|teamManager;/);

const teamSeasons = component("AdminTeamSeasons");
assert.match(teamSeasons, /const allowed=!!user\?\.id && roles\.some\(r=>\["super_admin","sport_admin","coach","team_manager"\]\.includes\(r\)\);/);
assert.match(teamSeasons, /if\(!allowed\)return/);
assert.match(teamSeasons, /x\.assignment_role==="sport_admin"&&x\.sport_id===team\.sport_id&&!x\.team_id/);

const athletes = component("AdminAthletes");
assert.match(athletes, /const allowed=superAdmin\\|\\|hasStaffAssignmentAccess;/);
assert.match(athletes, /setHasStaffAssignmentAccess\\(\\(staff\\.data\\|\\|\\[\\]\\)\\.some\\(x=>\\["sport_admin","team_manager","coach"\\]\\.includes\\(x\\.assignment_role\\)&&\\(!x\\.starts_on\\|\\|x\\.starts_on<=today\\)&&\\(!x\\.ends_on\\|\\|x\\.ends_on>=today\\)\\)\\);/);
assert.match(athletes, /a\\.assignment_role==="sport_admin"&&a\\.sport_id===t\\.sport_id&&!a\\.team_id/);
assert.match(athletes, /const availableTeams=manageableTeams\\.filter/);

const rosters = component("AdminRosters");
assert.match(rosters, /from\("sport_admin_assignments"\)/, "Roster team selector must load assignment scope");
assert.match(rosters, /assignment_role/);
assert.match(rosters, /assignment\.assignment_role==="sport_admin"&&assignment\.sport_id===team\.sport_id&&!assignment\.team_id/);
assert.match(rosters, /starts_on/);
assert.match(rosters, /ends_on/);
assert.match(rosters, /roles\.includes\("super_admin"\)/, "Super admins retain global roster access");
assert.match(rosters, /if\(!allowed\)return/);

const declaredRoutes = new Set([...app.matchAll(/<Route path="([^"]+)"/g)].map(match => match[1]));
const dashboardLinks = [...dashboard.matchAll(/to:"(\/admin\/[^"]+)"/g)].map(match => match[1]);
assert.ok(dashboardLinks.length > 0, "Dashboard should expose admin modules");
const missingRoutes = [...new Set(dashboardLinks)].filter(path => !declaredRoutes.has(path));
assert.deepEqual(missingRoutes, [], "Every dashboard module link must have a matching route");

for (const [label, source] of [["Supabase client", supabaseClient], [".env.example", envExample]]) {
  assert.doesNotMatch(source, /SERVICE_ROLE|YOCO_SECRET|TICKET_SIGNING_KEY/i, `${label} must not contain server-side secrets`);
}

console.log(`Admin access checks passed: ${new Set(dashboardLinks).size} dashboard routes, team assignment scoping, role gates and browser-secret guard.`);
