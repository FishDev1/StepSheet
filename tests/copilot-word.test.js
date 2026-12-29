// Plain-named Copilot helpers, including "Turn a Word document into steps".
const { ok, run, openApp } = require("./lib");
run("copilot word doc", async b => {
  const { p, errs } = await openApp(b, { viewport: { width: 1280, height: 900 } });
  await p.evaluate(() => { D = blankDoc(); render(); });
  await p.click('[data-act="copilot"]');
  const labels = await p.$$eval(".menu button", x => x.map(e => e.textContent));
  ok(/Turn a Word document into steps/.test(labels[0]) && labels.some(l => /Paste Copilot's answer/.test(l)) && labels.some(l => /Clean up and combine my steps/.test(l)), "Menu names say what each one does " + JSON.stringify(labels));
  await p.locator(".menu button").first().click(); await p.waitForSelector(".cpsteps");
  const how = await p.textContent("#dlg");
  ok(/Copilot app or Teams/.test(how) && /Attach your Word document/.test(how) && /not the Copilot button inside Word/.test(how), "Word dialog explains where to go and to attach the file");
  await p.evaluate(() => { window.__c = null; navigator.clipboard.writeText = async t => { window.__c = t; }; });
  await p.click("#dlg [data-c]"); await p.waitForTimeout(100);
  ok(await p.evaluate(() => /I attached a Word document/.test(window.__c || "") && /## Pictures/.test(window.__c)), "Copy puts the Word-document request on the clipboard");
  ok(/Copied ✓/.test(await p.textContent("#dlg [data-c]")), "Copy button confirms");
  await p.click("#dlg [data-p]"); await p.waitForSelector("#pasteBox");
  ok(true, "'Paste Copilot's answer' goes straight to the paste box");
  const ans = "Here are the steps from your document:\n```\nTitle: Bow Rail Install\nSection: PREP\n1. [Safety] Wear SAFETY GLASSES and GLOVES\n2. [Work Content] Mark RAIL locations per DRAWING\nSection: INSTALL\n3. [Work Content] Drill 3/8\" HOLES at marks [Link: If it fails, go to Step 2]\n4. [Verify] Verify RAIL is level\n```\n## Pictures\n- Step 2: drawing of rail layout\n- Step 4: level on rail";
  await p.fill("#pasteBox", ans);
  ok(/4 steps found, title "Bow Rail Install"/.test(await p.textContent("#pastePrev")), "A typical answer reads as 4 steps; the Pictures list is ignored");
  await p.click('#dlg [data-a="append"]'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => D.tasks.length === 5 && D.header.udc1 === "Bow Rail Install" && D.tasks[1].section === "PREP" && D.tasks[3].section === "INSTALL" && calloutText(D.tasks[3].callouts[0]) === "If it fails, go to Step 3"), "Steps, sections and links come in (after the starting PPE step)");
  // write-from-scratch fills the job in
  await p.click('[data-act="copilot"]'); await p.locator(".menu button", { hasText: "Write new steps" }).click(); await p.waitForSelector("#prJob");
  await p.fill("#prJob", "install the stern rail"); await p.click("#dlg [data-c]"); await p.waitForTimeout(100);
  ok(await p.evaluate(() => /Write the work instruction steps for: install the stern rail/.test(window.__c)), "Write-new-steps puts the job into the request");
  ok(!errs.length, "No console errors " + JSON.stringify(errs));
});
