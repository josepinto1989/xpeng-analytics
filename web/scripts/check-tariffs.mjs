import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { launchBrowser, isolatedPage, url } from "./rc2-browser.mjs";
import { ownerFixture } from "./owner-fixture.mjs";
import { importHistory } from "../src/engine/native-engine.js";
import { APP_VERSION } from "../src/version.js";

const { history } = await ownerFixture();
const browser = await launchBrowser();
try {
  for (const mobile of [true,false]) {
    const page = await isolatedPage(browser,{viewport:mobile?{width:360,height:800}:{width:1366,height:900}});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.setDefaultTimeout(5000);
    await page.addInitScript(({mobile,version})=>{
      const prefs={"tutorial-v1":"complete","view-mode":mobile?"simple":"advanced","whats-new":version,
        locale:mobile?"pt-PT":"en",theme:mobile?"light":"dark",units:mobile?"metric":"imperial"};
      for(const [key,value] of Object.entries(prefs)) localStorage.setItem("staging.xpeng-analytics-"+key,value);
    },{mobile,version:APP_VERSION});
    await page.goto(url);
    await page.locator("#xpeng-files:enabled").setInputFiles({name:"sample.xpeng",mimeType:"application/octet-stream",buffer:Buffer.from(await history.arrayBuffer())});
    await page.locator(".motion-strip").waitFor();
    const click = text=>page.getByText(text,{exact:true}).filter({visible:true}).first().click();
    if (!mobile) await click("Vehicle");
    await click(mobile?"O meu carro":"My XPENG");
    await click(mobile?"Tarifários de eletricidade":"Electricity tariffs");
    const manager=page.locator(".tariff-manager:visible").first();
    const form=manager.locator("form");
    const price=form.locator('input[inputmode="decimal"]').first();
    await form.locator("select").first().selectOption("home");
    await price.fill("oops");
    await price.press("Enter");
    await manager.locator('[role="alert"]').waitFor();
    await price.fill("0,20");
    await price.press("Enter");
    await manager.locator('[role="status"]').waitFor();
    await manager.locator(".active-tariff .secondary-button").click();
    await price.fill("0.30");
    await form.locator("button[type=submit]").click();
    await manager.locator('[role="status"]').filter({hasText:"0.3"}).waitFor();
    await form.locator("select").first().selectOption("work");
    await price.fill("0,12");
    await price.press("Enter");
    await manager.locator('[role="status"]').filter({hasText:"0.12"}).waitFor();
    assert.equal(await manager.locator(".tariff-heading option").count(),2);
    await manager.scrollIntoViewIfNeeded();
    assert.ok(await manager.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth+1));
    if(process.env.TARIFF_SHOTS) await page.screenshot({path:process.env.TARIFF_SHOTS+(mobile?"mobile":"desktop")+".png"});
    await manager.locator(".active-tariff .secondary-button").click();
    await form.locator("select").nth(1).selectOption("time");
    await form.locator("input").nth(2).fill("");
    await form.locator("button[type=submit]").click();
    await manager.locator("[role=alert]").waitFor();
    await form.locator("input").nth(2).fill("0,08");
    await form.locator("button[type=submit]").click();
    await manager.locator(".active-tariff").filter({hasText:"0.08"}).waitFor();
    if (!mobile) {
      await click("Energy");
      await click("Charging");
      await click("Charging cost");
      const manual=page.locator("[name=manual-charge-cost]");
      await manual.fill("8,50");
      await click("Save cost");
      await page.locator(".ownership-editor [role=status]").waitFor();
      await manual.fill("8,50,1");
      await click("Save cost");
      await page.locator(".ownership-editor [role=alert]").waitFor();
      await page.getByRole("button",{name:"Add more data",exact:true}).click();
    }
    const [download]=await Promise.all([page.waitForEvent("download"),click(mobile?"Exportar histórico atual":"Export current history")]);
    const saved=await importHistory(new Blob([await readFile(await download.path())]));
    assert.deepEqual(saved.ownership.tariffs.map(t=>[t.name,t.pricePerKwh]),[[mobile?"Casa":"Home",0.30],[mobile?"Trabalho":"Work",0.12]]);
    assert.equal(saved.ownership.tariffs[1].offPeakPricePerKwh,0.08);
    if(!mobile) assert.equal(saved.ownership.chargeCategories[0].manualCost,8.5);
    assert.deepEqual(errors,[]);
    console.log("Tariffs saved and reopened",mobile?"PT simple":"EN advanced");
    await page.context().close();
  }
} finally { await browser.close(); }
