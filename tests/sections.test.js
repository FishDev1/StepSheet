// Sections: a named step starts a new PDF page with its own subtitle.
const { ok, run, openApp, FIXTURE, fs } = require("./lib");
const { devices } = require("playwright");
const { execFileSync } = require("child_process");
const os = require("os"), path = require("path");
run("sections", async b => {
  const { p, errs } = await openApp(b, devices["iPad Pro 11 landscape"]);
  await p.evaluate(() => { D = blankDoc(); D.tasks = []; D.header.udc1 = "PONTOON ASSEMBLY"; D.header.udc2 = "FULL BUILD";
    for (let k = 0; k < 7; k++) { const t = blankTask(D.default_ppp); t.caption = "Step text " + (k + 1); D.tasks.push(t); } sel = new Set([2]); render(); });
  await p.locator('#stepbar [data-act="section"]').tap(); await p.keyboard.type("STATION 1 - FLOOR"); await p.locator("#cap0").tap(); await p.waitForTimeout(150);
  ok(await p.evaluate(() => D.tasks[2].section === "STATION 1 - FLOOR"), "§ Section starts a section at the selected step");
  await p.evaluate(() => { sel = new Set([5]); render(); }); await p.locator('#stepbar [data-act="section"]').tap(); await p.keyboard.type("ELECTRICAL DEPT"); await p.locator("#cap0").tap(); await p.waitForTimeout(150);
  ok(await p.locator(".secbar").count() === 2, "Each section shows as a bar above its first step");
  const pages = await p.evaluate(() => groupPages(D.tasks).map(([L, ix, sub]) => [ix, sub]));
  ok(JSON.stringify(pages) === JSON.stringify([[[0, 1], null], [[2, 3, 4], "STATION 1 - FLOOR"], [[5, 6], "ELECTRICAL DEPT"]]), "Each section starts a new page " + JSON.stringify(pages));
  const pdf = await p.evaluate(async () => { const u = await buildInstructions(D, "t.pdf"); const a = new Uint8Array(u instanceof Blob ? await u.arrayBuffer() : u); let s = ""; for (const c of a) s += String.fromCharCode(c); return btoa(s); });
  const f = path.join(os.tmpdir(), "sec.pdf"); fs.writeFileSync(f, Buffer.from(pdf, "base64"));
  const txt = execFileSync("pdftotext", ["-layout", f, "-"]).toString().split("\f");
  ok(/FULL BUILD/.test(txt[0]) && /STATION 1 - FLOOR/.test(txt[1]) && !/FULL BUILD/.test(txt[1]) && /ELECTRICAL DEPT/.test(txt[2]), "PDF subtitles: document subtitle, then each section's name");
  ok(await p.evaluate(() => { const d = parseSoe(new TextDecoder("iso-8859-1").decode(serializeSoe(D))); return d.tasks[2].section === "STATION 1 - FLOOR" && d.tasks[5].section === "ELECTRICAL DEPT" && !d.tasks[3].section; }), ".soe keeps the sections");
  await p.evaluate(() => { sel = new Set([2]); render(); }); await p.locator('#stepbar [data-act="dup"]').tap();
  ok(await p.evaluate(() => D.tasks[3].caption === "Step text 3" && !D.tasks[3].section && D.tasks[2].section === "STATION 1 - FLOOR"), "Duplicating a section's first step doesn't start another section");
  await p.locator('[data-secrm="6"]').tap();
  await p.waitForTimeout(100);
  ok(await p.evaluate(() => D.tasks.filter(t => t.section).length === 1 && D.tasks.length === 8), "× removes a section but keeps its steps");
  await p.fill("#sec2", ""); await p.locator("#cap0").tap(); await p.waitForTimeout(150);
  ok(await p.evaluate(() => !D.tasks.some(t => t.section)) && await p.locator(".secbar").count() === 0, "Clearing a section's name removes it");
  await p.evaluate(() => { sel = new Set([1]); render(); }); await p.locator('#stepbar [data-act="section"]').tap(); await p.locator("#cap0").tap(); await p.waitForTimeout(150);
  ok(await p.locator(".secbar").count() === 0, "Starting a section and leaving it empty doesn't leave an empty bar");
  ok(!errs.length, "No console errors " + JSON.stringify(errs));
  // Copilot copy / paste / reformat keep sections
  await p.evaluate(() => { D = blankDoc(); D.tasks = []; for (let k = 0; k < 6; k++) { const t = blankTask(); t.caption = "Step " + (k + 1); D.tasks.push(t); }
    D.tasks[2].section = "STATION 1 - FLOOR"; D.tasks[4].section = "ELECTRICAL"; render(); });
  const st = await p.evaluate(() => stepsText());
  ok(/2\. \[Work Content\] Step 2\nSection: STATION 1 - FLOOR\n3\. /.test(st) && /Section: ELECTRICAL\n5\. /.test(st), "Copy for Copilot puts each Section line before its first step");
  ok(await p.evaluate(() => /Keep every Section line exactly/.test(vwiSourceText()) && /Section: ELECTRICAL/.test(vwiSourceText())), "Reformat request tells Copilot to keep the Section lines");
  const pr = await p.evaluate(() => { const r = parseSteps("Title: X\n```\n1. [Work Content] {1} A\n2. [Work Content] {2} B\n## Section: STATION 1 - FLOOR\n3. [Work Content] {3,4} C and D\n**Section: ELECTRICAL**\n4. [Work Content] {5} E\n5. [Verify] {6} F\n```\n## What was improved\n- stuff"); return { n: r.steps.length, sec: r.steps.map(s => s.section), has: r.hasSections }; });
  ok(pr.n === 5 && pr.has && JSON.stringify(pr.sec) === JSON.stringify(["", "", "STATION 1 - FLOOR", "ELECTRICAL", ""]), "Paste reads Section lines in Copilot's usual styles " + JSON.stringify(pr));
  await p.evaluate(() => reviewPaste(parseSteps("1. [Work Content] {1} A\n2. [Work Content] {2} B\nSection: STATION 1 - FLOOR\n3. [Work Content] {3,4} C and D\nSection: ELECTRICAL DEPT\n4. [Work Content] {5} E\n5. [Verify] {6} F")));
  await p.waitForSelector(".revlist");
  ok(await p.locator(".revsec").count() === 2 && /ELECTRICAL\s*→\s*ELECTRICAL DEPT/.test(await p.locator(".revsec.chg").textContent()), "Review shows each section, and flags a renamed one");
  await p.click("#dlg [data-apply]"); await p.waitForTimeout(200);
  ok(await p.evaluate(() => JSON.stringify(D.tasks.map(t => t.section || "")) === JSON.stringify(["", "", "STATION 1 - FLOOR", "ELECTRICAL DEPT", ""])), "After Review & replace the sections are where Copilot put them");
  // Copilot left the Section lines out: the steps keep their own sections
  await p.evaluate(() => { D.tasks[2].section = "STATION 1"; reviewPaste(parseSteps("1. [Work Content] {1} A2\n2. [Work Content] {2} B2\n3. [Work Content] {3} C2\n4. [Work Content] {4} E2\n5. [Verify] {5} F2")); });
  await p.waitForSelector(".revlist"); await p.click("#dlg [data-apply]"); await p.waitForTimeout(200);
  ok(await p.evaluate(() => D.tasks[2].section === "STATION 1" && D.tasks[3].section === "ELECTRICAL DEPT"), "If Copilot drops every Section line, each step keeps its section");
  await p.evaluate(() => { D.tasks = []; render(); }); 
  await p.evaluate(() => { const r = parseSteps("1. [Safety] PPE\nSection: ASSEMBLY\n2. [Work Content] Build"); D.tasks = [blankTask()]; render(); return r; });
  await p.evaluate(() => { copilotDo("paste"); }); await p.waitForSelector("#pasteBox"); await p.fill("#pasteBox", "1. [Safety] PPE\nSection: ASSEMBLY\n2. [Work Content] Build"); await p.click('#dlg [data-a="append"]'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => D.tasks.length === 2 && D.tasks[1].section === "ASSEMBLY"), "Add to bottom keeps sections too");
  const ph = await openApp(b, devices["iPhone 13"]);
  ok(await ph.p.evaluate(() => { const b = document.querySelector('.mobbar [data-act="section"]'); return b && b.offsetParent !== null && document.documentElement.scrollWidth <= innerWidth; }), "Phones have a Section button in the bottom bar");
});
