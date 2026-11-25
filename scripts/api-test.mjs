// End-to-end API test (56 checks). Run ONLY against a local dev server with the in-memory store
// (no Upstash env vars), never against production: it creates, resets and deletes teams.
//   ADMIN_KEY=test-admin-key-123 npx next dev -p 3123
//   node scripts/api-test.mjs http://localhost:3123
// The ADMIN_KEY env var given to this script must match the server's (default below is a local test value).
const BASE = process.argv[2] || "http://localhost:3123";
const ADMIN_KEY = process.env.ADMIN_KEY || "test-admin-key-123";
if (!/localhost|127.0.0.1/.test(BASE)) { console.error("Refusing to run against a non-local server."); process.exit(1); }
let failures = 0;
const check = (label, cond, info) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${label}${cond ? "" : "  → " + JSON.stringify(info)}`);
  if (!cond) failures++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// One accepted [key, value] for each real game in checkpoint 1, slots 0-3 (see server/answers/).
const SOL = {
  0: ["grid_state", "01212-03013-11302-02220-13030"],
  1: ["escape_state", "P0:5,2|B1:1,0|B2:0,0|B3:0,3|B4:3,3|B5:5,3|B6:1,4|B7:0,5|B8:3,0|B9:4,3"],
  2: ["mirror_config", "0,5:3|2,1:2|2,3:3|5,1:1|5,5:0"],
  3: ["picross_state", "0011100011111000101001100011110001110010010110110"],
};

function client() {
  const jar = {};
  return {
    jar,
    async call(method, path, body, raw = false) {
      const headers = { cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join("; ") };
      if (body !== undefined) headers["content-type"] = "application/json";
      const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
      for (const c of res.headers.getSetCookie()) {
        const [kv] = c.split(";");
        const [k, v] = kv.split("=");
        if (v) jar[k] = v; else delete jar[k];
      }
      const data = raw ? await res.text() : await res.json().catch(() => null);
      return { status: res.status, data };
    },
  };
}

const uniq = Date.now().toString(36).slice(-4);
const A = client(), B = client(), admin = client(), A2 = client();
const nameA = `Alpha ${uniq}`, nameB = `Bravo ${uniq}`;

let r = await A.call("POST", "/api/team", { name: nameA });
check("register A", r.status === 200 && r.data.phase === "ready" && r.data.name === nameA, r);
check("team cookie is httpOnly token (not readable as JSON state)", !!A.jar.bb_team, A.jar);
{
  const [id, secret] = decodeURIComponent(A.jar.bb_team).split(".");
  const forged = await fetch(BASE + "/api/state", { headers: { cookie: `bb_team=${id}.${secret.slice(0, -1)}${secret.at(-1) === "x" ? "y" : "x"}` } });
  check("forged team cookie (right id, wrong secret) → 401", forged.status === 401, forged.status);
}
r = await B.call("POST", "/api/team", { name: nameA.toUpperCase() });
check("duplicate name rejected (case-insensitive)", r.status === 409 && r.data.error === "name-taken", r);
r = await A.call("POST", "/api/team", { name: "Something else" });
check("same browser re-register returns existing team", r.status === 200 && r.data.name === nameA, r);
r = await B.call("POST", "/api/team", { name: "x" });
check("too-short name rejected", r.status === 400, r);
r = await B.call("POST", "/api/team", { name: nameB });
check("register B", r.status === 200, r);

r = await A.call("POST", "/api/answer", { slot: 0, key: SOL[0][0], value: SOL[0][1] });
check("answer before start refused", r.status === 409 && r.data.error === "not-started", r);

// no JSON content type
const raw = await fetch(BASE + "/api/answer", { method: "POST", headers: { cookie: `bb_team=${A.jar.bb_team}`, "content-type": "text/plain" }, body: "{}" });
check("non-JSON body refused (415)", raw.status === 415, raw.status);

r = await A.call("POST", "/api/start");
check("start A", r.status === 200 && r.data.phase === "playing" && r.data.deadline - r.data.startedAt === 45 * 60 * 1000, r.data);
const started = r.data.startedAt;
r = await A.call("POST", "/api/start");
check("start is idempotent", r.data.startedAt === started, r.data);

r = await A.call("POST", "/api/answer", { slot: 1, key: SOL[1][0], value: SOL[1][1] });
check("answering a future slot refused", r.status === 409 && r.data.error === "wrong-slot", r);
r = await A.call("POST", "/api/answer", { slot: 0, key: "nope", value: "x" });
check("unknown key refused", r.status === 400 && r.data.error === "bad-key", r);
r = await A.call("POST", "/api/answer", { slot: 0, key: SOL[0][0], value: "wrong" });
check("wrong answer → correct:false only", r.status === 200 && r.data.correct === false && Object.keys(r.data).length === 1, r);
r = await A.call("POST", "/api/answer", { slot: 0, key: SOL[0][0], value: "  " + SOL[0][1].toLowerCase() + " " });
check("correct answer (normalised) completes game", r.data.correct === true && r.data.completed === true, r);
check("solving answer carries the new state (Solved box)", r.data.state?.phase === "volunteer" && r.data.state?.score === 50, r.data);
r = await A.call("GET", "/api/state");
check("score 50, phase volunteer", r.data.score === 50 && r.data.phase === "volunteer" && r.data.completed === 1, r.data);
r = await A.call("POST", "/api/answer", { slot: 0, key: SOL[0][0], value: SOL[0][1] });
check("re-answering a completed game does not re-score", r.status === 409, r);
r = await A.call("POST", "/api/answer", { slot: 1, key: SOL[1][0], value: SOL[1][1] });
check("next game blocked until volunteer continue", r.status === 409 && r.data.error === "awaiting-volunteer", r);
r = await A.call("POST", "/api/continue", { slot: 0 });
check("continue after volunteer", r.status === 200 && r.data.phase === "playing" && r.data.acked === 1 && r.data.current.slot === 1, r.data);
r = await A.call("POST", "/api/continue", { slot: 0 });
check("continue is idempotent", r.status === 200 && r.data.acked === 1, r.data);

for (const s of [1, 2, 3]) {
  await A.call("POST", "/api/answer", { slot: s, key: SOL[s][0], value: SOL[s][1] });
  await A.call("POST", "/api/continue", { slot: s });
}
r = await A.call("GET", "/api/state");
check("after 4 minis: score 200, current is Black Box", r.data.score === 200 && r.data.current.kind === "blackbox" && r.data.current.checkpoint === 1 && r.data.current.game === 5, r.data);

r = await A.call("POST", "/api/hint", { slot: 3 });
check("hint for wrong slot refused", r.status === 409, r);
const costs = [];
for (let i = 0; i < 3; i++) {
  r = await A.call("POST", "/api/hint", { slot: 4 });
  costs.push(r.data.cost);
  check(`hint ${i + 1} bought`, r.data.ok === true && r.data.index === i + 1 && typeof r.data.hint === "string", r.data);
}
check("hint costs are 15/25/35", JSON.stringify(costs) === "[15,25,35]", costs);
r = await A.call("POST", "/api/hint", { slot: 4 });
check("4th hint → no-hints-left", r.data.ok === false && r.data.reason === "no-hints-left", r.data);
r = await A.call("GET", "/api/state");
check("score 125 after hints, hints restored in state", r.data.score === 125 && r.data.hints.length === 3, r.data);
r = await A.call("POST", "/api/answer", { slot: 4, key: "gates", value: " nor,xor,notb,nand " });
check("Black Box solved (+100)", r.data.completed === true, r.data);
r = await A.call("GET", "/api/state");
check("score 225", r.data.score === 225, r.data.score);
await A.call("POST", "/api/continue", { slot: 4 });

// parallel double-submit must only score once
// slot 5 = mini-circuit-match: 9 card pairs; the last one is sent 3� in parallel
const PAIRS5 = [["k7", "k18"], ["k14", "k15"], ["k6", "k8"], ["k1", "k10"], ["k16", "k12"], ["k3", "k13"], ["k17", "k2"], ["k11", "k9"], ["k5", "k4"]];
await A.call("POST", "/api/answer", { slot: 5, key: "pair", value: ["k7", "k2"] });
for (const p of PAIRS5.slice(0, -1)) await A.call("POST", "/api/answer", { slot: 5, key: "pair", value: p });
const both = await Promise.all([1, 2, 3].map(() => A.call("POST", "/api/answer", { slot: 5, key: "pair", value: PAIRS5.at(-1) })));
r = await A.call("GET", "/api/state");
check("parallel correct submits score once (275)", r.data.score === 275, { score: r.data.score, both: both.map((b) => b.data) });

// brute-force cooldown on B
await B.call("POST", "/api/start");
let last;
for (let i = 0; i < 5; i++) last = await B.call("POST", "/api/answer", { slot: 0, key: SOL[0][0], value: "guess" + i });
check("5th wrong in a row → cooldown", last.data.correct === false && last.data.cooldownMs === 15000, last.data);
r = await B.call("POST", "/api/answer", { slot: 0, key: SOL[0][0], value: SOL[0][1] });
check("even the right answer is refused during cooldown", r.data.correct === false && r.data.cooldownMs > 0, r.data);

// violations
r = await B.call("POST", "/api/violation", { kind: "blur" });
check("violation 1 = warning", r.data.violations === 1 && r.data.eliminated === false && r.data.counted, r.data);
r = await B.call("POST", "/api/violation", { kind: "fullscreen" });
check("burst of events debounced", r.data.counted === false && r.data.violations === 1, r.data);
await sleep(2700);
r = await B.call("POST", "/api/violation", { kind: "fullscreen" });
check("violation 2 = eliminated", r.data.eliminated === true && r.data.violations === 2, r.data);
r = await B.call("POST", "/api/answer", { slot: 0, key: SOL[0][0], value: SOL[0][1] });
check("eliminated team refused", r.status === 403 && r.data.error === "eliminated", r);

// admin
r = await admin.call("GET", "/api/admin/overview");
check("overview without login → 401", r.status === 401, r);
r = await admin.call("POST", "/api/admin/login", { password: "wrong" });
check("wrong admin password → 401", r.status === 401, r);
r = await admin.call("POST", "/api/admin/login", { password: ADMIN_KEY });
check("admin login", r.status === 200 && !!admin.jar.bb_admin && admin.jar.bb_admin !== ADMIN_KEY, r);
r = await admin.call("GET", "/api/admin/overview");
const rowA = r.data.teams.find((t) => t.name === nameA), rowB = r.data.teams.find((t) => t.name === nameB);
check("overview lists teams ranked", r.status === 200 && rowA.rank < rowB.rank && rowB.phase === "eliminated", { rowA, rowB });
check("overview has no activity log", !("log" in r.data), Object.keys(r.data));
check("overview leaks no answers/hints", !JSON.stringify(r.data).includes("NOTB,NAND") && !JSON.stringify(r.data).includes("Cheat sheet") && !JSON.stringify(r.data).includes("BLACKBOX"), "");

r = await admin.call("POST", "/api/admin/action", { action: "reinstate", teamId: rowB.id });
r = await B.call("GET", "/api/state");
check("reinstate clears elimination and violations", r.data.phase === "playing" && r.data.violations === 0, r.data);

r = await admin.call("POST", "/api/admin/action", { action: "addTime", teamId: rowB.id, minutes: 5 });
r = await B.call("GET", "/api/state");
check("addTime +5 min", r.data.deadline - r.data.startedAt === 50 * 60 * 1000, r.data);

r = await admin.call("POST", "/api/admin/action", { action: "skipGame", teamId: rowB.id });
r = await B.call("GET", "/api/state");
check("skipGame completes current game with 0 points", r.data.completed === 1 && r.data.score === 0 && r.data.phase === "volunteer", r.data);

r = await admin.call("POST", "/api/admin/action", { action: "adjustScore", teamId: rowB.id, delta: 30 });
r = await B.call("GET", "/api/state");
check("adjustScore +30", r.data.score === 30, r.data.score);

r = await admin.call("POST", "/api/admin/action", { action: "rejoinCode", teamId: rowA.id });
const code = r.data.code;
check("rejoin code issued", /^\d{6}$/.test(code), r.data);
r = await A2.call("POST", "/api/team/rejoin", { name: nameA, code: "000000" === code ? "111111" : "000000" });
check("wrong rejoin code refused", r.status === 403, r);
r = await A2.call("POST", "/api/team/rejoin", { name: nameA.toLowerCase(), code });
check("rejoin on new device keeps progress", r.status === 200 && r.data.score === 275, r.data);
r = await A.call("GET", "/api/state");
check("old device is logged out", r.status === 401, r);
r = await A2.call("POST", "/api/team/rejoin", { name: nameA, code });
check("rejoin code is single-use", r.status === 403, r);

r = await admin.call("GET", "/api/admin/export", undefined, true);
check("CSV export", r.status === 200 && r.data.includes("rank,") === false && r.data.includes('"rank"') && r.data.includes(nameA), r.data.slice(0, 200));

r = await admin.call("POST", "/api/admin/action", { action: "setRegistration", open: false });
r = await client().call("POST", "/api/team", { name: `Late ${uniq}` });
check("registration closed blocks new teams", r.status === 403 && r.data.error === "registration-closed", r);
await admin.call("POST", "/api/admin/action", { action: "setRegistration", open: true });

r = await admin.call("POST", "/api/admin/action", { action: "resetTeam", teamId: rowB.id });
r = await B.call("GET", "/api/state");
check("resetTeam returns team to the start", r.data.phase === "ready" && r.data.score === 0 && r.data.completed === 0, r.data);

r = await admin.call("POST", "/api/admin/action", { action: "deleteTeam", teamId: rowB.id });
r = await B.call("GET", "/api/state");
check("deleteTeam logs the team out", r.status === 401, r);
r = await client().call("POST", "/api/team", { name: nameB });
check("deleted team's name is free again", r.status === 200, r);

console.log(failures ? `\n${failures} FAILED` : "\nALL PASSED");
process.exit(failures ? 1 : 0);
