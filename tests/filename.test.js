// Saving an untitled file gives it a real name; tapping the file name renames it.
const { ok, run, openApp } = require("./lib");
const { devices } = require("playwright");
run("file names", async b => {
  // iPad / phone: no save window, so StepSheet asks for the name
  const { p, errs } = await openApp(b, devices["iPad Pro 11 landscape"]);
  await p.evaluate(() => { delete window.showSaveFilePicker; window.__saved = []; anchorSave = (n) => window.__saved.push(n);
    D = blankDoc(); D.header.udc1 = "RAIL INSTALL"; D.header.udc4 = "OPS-SOP-000123"; render(); });
  await p.click('[data-act="save"]'); await p.waitForSelector("#fnIn");
  ok(await p.inputValue("#fnIn") === "000123 RAIL INSTALL", "Untitled file: Save suggests the number and title from the header");
  await p.fill("#fnIn", "Fuel tank test"); await p.click('#dlg [data-r="1"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => window.__saved[0] === "Fuel tank test.soe" && D.name === "Fuel tank test.soe" && !dirty), "The file saves with the typed name");
  ok(/Fuel tank test\.soe/.test(await p.textContent("#fname")), "The top bar shows the new name");
  await p.click('[data-act="save"]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => window.__saved[1] === "Fuel tank test.soe") && !(await p.isVisible("#fnIn")), "Saving again doesn't ask");
  await p.click("#fname"); await p.waitForSelector("#fnIn"); await p.fill("#fnIn", "Rail: v2/final"); await p.keyboard.press("Enter"); await p.waitForTimeout(150);
  ok(await p.evaluate(() => D.name === "Rail v2-final.soe" && dirty), "Tapping the file name renames it (characters files can't have are removed)");
  await p.evaluate(() => { D = blankDoc(); render(); });
  await p.click('[data-act="save"]'); await p.waitForSelector("#fnIn");
  ok(await p.inputValue("#fnIn") === "", "With an empty header the name box starts empty");
  await p.click('#dlg [data-r="1"]'); ok(await p.isVisible("#fnIn"), "An empty name isn't accepted");
  await p.click('#dlg [data-r="0"]'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => window.__saved.length === 2 && D.name === "untitled.soe"), "Cancel saves nothing");
  ok(!errs.length, "No console errors " + JSON.stringify(errs));
  // Computer with a save window: the window opens with the suggested name
  const c = await openApp(b, { viewport: { width: 1280, height: 900 } });
  const sug = await c.p.evaluate(async () => { let got; window.showSaveFilePicker = async o => { got = o.suggestedName; throw Object.assign(new Error("x"), { name: "AbortError" }); };
    D = blankDoc(); D.header.udc1 = "RAIL INSTALL"; D.header.udc4 = "OPS-SOP-000123"; render(); await doSave(false); return got; });
  ok(sug === "000123 RAIL INSTALL.soe", "Computer: the save window suggests the header name (" + sug + ")");
});
