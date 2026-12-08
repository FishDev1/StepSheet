// Copilot fills in the analysis: request text, reading the answer, review, apply, undo.
const { ok, run, openApp, FIXTURE, fs } = require("./lib");
run("copilot analysis", async b => {
  const { p, errs } = await openApp(b, { viewport: { width: 1366, height: 900 } });
  await p.evaluate(s => { loadDoc(parseSoe(s)); tab = "an"; render(); }, fs.readFileSync(FIXTURE).toString("latin1"));
  await p.click('.anhead [data-cp="analysis"]'); await p.waitForSelector("#anPaste");
  await p.fill("#anCtx", "2 operators, parts cart 10 ft away");
  const req = await p.evaluate(() => analysisSourceText("2 operators, parts cart 10 ft away"));
  ok(/Think Deeper/.test(req) && /SECONDS/.test(req) && /About this job.*2 operators/.test(req) && /^1\. \[Safety\].*\(current: time 10; value NVA/m.test(req), "Request explains the fields, carries the job notes and each step's current analysis");
  ok(/[^\x00-\x7f]/.test(req.replace(/[…–]/g, "")) === false, "Request is plain text Copilot pastes cleanly");
  const answer = "Here you go:\n```\nANALYSIS\n1 | time: 25 | value: NVA | activity: Setup | by: Labor | wastes: none | why: Gloves and glasses.\n" +
    "2 | time: 60 sec | value: VA | activity: Work | by: Machine + Labor | wastes: Motion, Waiting | why: Positions rail; walks to cart.\n" +
    "**3** | time: 15 | value: TQC (Check & Verify) | activity: Work | by: Labor | wastes: none | why: Measures gap.\n" +
    "9 | time: 5 | value: VA | activity: Work | by: Labor | wastes: none | why: no such step\n```\n## Biggest opportunities\n1. Move the cart.";
  await p.fill("#anPaste", answer);
  ok(/3 of 4 steps/.test(await p.textContent("#anPrev")), "Preview counts the steps it understood (ignores a step that doesn't exist)");
  await p.click('#dlg [data-r]'); await p.waitForSelector(".anrev");
  ok(await p.locator(".anrev tbody tr").count() === 3 && await p.locator(".anrev td.chg").count() > 0, "Review lists each step with changes highlighted");
  ok(await p.isVisible("#anKeep") && await p.isChecked("#anKeep"), "Steps that already have times: 'keep my times' is offered and on");
  await p.uncheck('[data-anrow="2"]');
  ok(/Apply to 2 steps/.test(await p.textContent("#dlg [data-ok]")), "Unticking a step leaves it out");
  const before = await p.evaluate(() => JSON.stringify(D.tasks.map(t => [t.cycletime, t.value_added, t.tqc, t.setup, t.work, t.wastes])));
  await p.click("#dlg [data-ok]"); await p.waitForTimeout(150);
  const t = await p.evaluate(() => D.tasks.map(t => ({ c: t.cycletime, va: t.value_added, nva: t.non_value_added, tq: t.tqc, su: t.setup.selected, wk: t.work, w: WASTES.filter(x => t.wastes[x]) })));
  ok(t[0].c === "10" && t[0].nva && t[0].su, "Step 1: kept the typed time, set NVA and Setup");
  ok(t[1].c === "45" && t[1].va && !t[1].su && t[1].wk.machine && t[1].wk.labor && JSON.stringify(t[1].w) === '["waiting","operatormovement"]', "Step 2: VA, Work, Machine + Labor, Waiting and Movement (Motion understood)");
  ok(!t[2].tq || t[2].c === "15", "Step 3 (unticked) left alone");
  ok(/Analysis filled in for 2 steps/.test(await p.textContent("#toast")), "Toast confirms with Undo");
  await p.click('#toast [data-act="undo"]'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => JSON.stringify(D.tasks.map(t => [t.cycletime, t.value_added, t.tqc, t.setup, t.work, t.wastes]))) === before, "Undo puts the analysis back exactly");
  // replace typed times when asked
  await p.evaluate(a => { const s = parseAnalysis(a); applyAnalysis(s, [0, 1], false); }, answer);
  ok(await p.evaluate(() => D.tasks[0].cycletime === "25" && D.tasks[1].cycletime === "60"), "With 'keep my times' off, Copilot's times replace typed ones");
  ok(await p.evaluate(() => { const d = parseSoe(new TextDecoder("iso-8859-1").decode(serializeSoe(D))); return d.tasks[1].cycletime === "60" && d.tasks[1].wastes.waiting && d.tasks[1].work.machine; }), "Filled-in analysis saves in the .soe");
  ok(!errs.length, "No console errors " + JSON.stringify(errs));
  // Reformat (VWI) bundles keep the analysis of the steps they combine
  await p.evaluate(s => { loadDoc(parseSoe(s)); const T = D.tasks;
    T[1].cycletime = "45"; T[1].value_added = true; T[1].non_value_added = false; T[1].tqc = false; T[1].work = { selected: true, machine: true, labor: true }; T[1].wastes.waiting = true;
    T[2].cycletime = "15"; T[2].value_added = false; T[2].non_value_added = false; T[2].tqc = true; T[2].setup = { selected: true, machine: false, labor: true }; T[2].work = { selected: false, machine: false, labor: false }; T[2].wastes.transport = true;
    T[0].section = "STATION 1"; tab = "vi"; render();
    reviewPaste(parseSteps("1. [Safety] {1} Wear PPE\n2. [Work Content] {2,3} Position RAIL and check GAP\n3. [Verify] {4} Verify FASTENERS")); }, fs.readFileSync(FIXTURE).toString("latin1"));
  await p.waitForSelector(".revlist");
  ok(/time 45 \+ 15 = 60 · Value Added · Work · wastes: Waiting, Transport/.test(await p.textContent(".revlist")), "Review shows the combined analysis for a bundled step");
  await p.click("#dlg [data-apply]"); await p.waitForTimeout(300);
  const m = await p.evaluate(() => D.tasks.map(t => ({ c: t.cycletime, v: valueClass(t), su: t.setup.selected, wk: t.work, w: WASTES.filter(x => t.wastes[x]), sec: t.section || "" })));
  ok(m.length === 3 && m[1].c === "60" && m[1].v === "VA" && !m[1].su && m[1].wk.machine && m[1].wk.labor && m[1].w.join() === "waiting,transport", "Bundled step: times add up, value by most time, Work, machine+labor and wastes combined " + JSON.stringify(m[1]));
  ok(m[0].c === "10" && m[0].sec === "STATION 1" && m[2].c === "20", "Single steps keep their own time and analysis, and their section");
  const { p: q } = await openApp(b, { viewport: { width: 1366, height: 900 } });
  ok(await q.evaluate(() => { let n = 0; const o = parseAnalysis("1. | time: 30s | value: Non-value added | activity: set-up | by: operator | wastes: Transportation; Over-processing"); const x = o.get(0); return x.time === "30" && x.value === "NVA" && x.setup && x.labor && !x.machine && x.wastes.join() === "overprocessing,transport".split(",").reverse().join() || JSON.stringify(x); }) === true, "Reader copes with Copilot's variations in wording");
});
