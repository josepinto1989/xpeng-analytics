import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {mkdir,readFile} from "node:fs/promises";
import {isolatedPage,url} from "./rc2-browser.mjs";
import {APP_VERSION} from "../src/version.js";
import {ownerFixture} from "./owner-fixture.mjs";

const engines=createRequire(import.meta.url)(process.env.XPENG_PLAYWRIGHT||"playwright");
const dir="../tmp/story31/gallery";
await mkdir(dir,{recursive:true});
const file=process.env.MOTION_SYNTHETIC || {name:"synthetic.xpeng",mimeType:"application/octet-stream",buffer:Buffer.from(await (await ownerFixture(5)).history.arrayBuffer())};
for (const name of (process.env.MOTION_BROWSERS||"chromium,firefox,webkit").split(",")) {
  const browser=await engines[name].launch();
  try {
    for(const mobile of [true,false]){
      const mode=mobile?"simple":"advanced";
      const page=await isolatedPage(browser,{viewport:mobile?{width:360,height:800}:{width:1366,height:900},reducedMotion:mobile?"reduce":"no-preference"});
      const errors=[];
      page.on("pageerror",err=>{errors.push(err.message);console.log(err.message);});
      page.setDefaultTimeout(15000);
      await page.addInitScript(({mode,mobile})=>{
        for(const [key,value] of Object.entries({"tutorial-v1":"complete","view-mode":mode,theme:mobile?"light":"dark",locale:mobile?"pt-PT":"en",units:mobile?"metric":"imperial"}))
          localStorage.setItem("staging.xpeng-analytics-"+key,value);
        localStorage.setItem("xpeng-analytics-view-mode","protected");
      },{mode,mobile});
      if(process.env.MOTION_SYNTHETIC) await page.clock.setFixedTime(new Date(2026, 5, 15, 12));
      await page.goto(url);
      const load=async()=>{
        await page.waitForFunction(()=>document.querySelector("#xpeng-files")?.disabled===false);
        await page.locator("#xpeng-files").setInputFiles(file);
        await page.locator(".motion-strip").waitFor();
      };
      const shot=async label=>{
        if(name==="chromium")await page.screenshot({path:dir+"/"+mode+"-"+label+".png",animations:"disabled"});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1 && [...document.querySelectorAll("dialog[open]")].every(el=>el.scrollWidth<=el.clientWidth+1)),label+" overflow");
      };
      await load();
      const dlg=page.locator("#motion[open]");
      await dlg.waitFor();
      await shot("news");
      assert.ok((await dlg.innerText()).includes(APP_VERSION));
      await dlg.locator(".pd-dialog-close").click();
      const strip=page.locator(".motion-strip");
      await strip.scrollIntoViewIfNeeded();
      await shot("overview");
      if(process.env.MOTION_SYNTHETIC){
        assert.match(await strip.locator("small").innerText(),/^(Neste dia|On this day)$/);
        assert.match(await strip.innerText(),/2025/);
        await strip.locator("button").first().click();
        assert.match(await strip.innerText(),/2024/);
      }
      await strip.locator("button").last().click();
      await dlg.locator(".motion-scene").waitFor();
      await shot("year");
      if(name==="chromium" && mobile){
        await dlg.locator(".motion-reel").click();
        await page.waitForFunction(()=>document.querySelector(".motion-kicker span")?.textContent.startsWith("2 /"));
        await dlg.locator(".motion-reel").press("ArrowLeft");
      }
      const reel=dlg.locator(".motion-reel");
      assert.equal(await dlg.locator(".motion-controls,.motion-actions select").count(),0);
      assert.equal(await dlg.locator("input").first().inputValue(),"7");
      assert.equal(await dlg.locator("input").last().inputValue(),"1.8");
      const fuelPanel=dlg.locator("details.motion-copy");
      await fuelPanel.locator("summary").click();
      await fuelPanel.locator("input").last().fill("1.95");
      assert.ok((await fuelPanel.locator("[aria-live]").innerText()).trim());
      await shot("fuel");
      await fuelPanel.locator("input").last().fill("1.8");
      await fuelPanel.locator("summary").click();
      await reel.scrollIntoViewIfNeeded();
      const box=await reel.boundingBox();
      await page.mouse.move(box.x+box.width*.8,box.y+55);
      await page.mouse.down();
      await page.mouse.move(box.x+box.width*.2,box.y+55);
      await page.mouse.up();
      assert.match(await dlg.locator(".motion-kicker span").innerText(),/^2 /);
      await reel.press("ArrowLeft");
      assert.match(await dlg.locator(".motion-kicker span").innerText(),/^1 /);
      if(mobile)assert.equal(await dlg.locator(".motion-scene").evaluate(el=>getComputedStyle(el).animationName),"none");
      const select=dlg.locator(".motion-select select").first();
      await select.selectOption("month");
      if(await dlg.locator(".motion-select select").last().locator("option").count()>1)
        await dlg.locator(".motion-select select").last().selectOption({index:1});
      if(process.env.MOTION_SYNTHETIC){
        await reel.press("ArrowRight");
        assert.match(await reel.locator("h3").innerText(),/mesmo mês|this month last year/);
      }
      await reel.press("End");
      await shot("month");
      const [download]=await Promise.all([page.waitForEvent("download"),dlg.locator(".motion-actions button").click()]);
      const png=await readFile(await download.path());
      assert.equal(png.readUInt32BE(16),3240);assert.equal(png.readUInt32BE(20),4050);
      await select.selectOption("all");
      await shot("lifetime");
      if(process.env.MOTION_SYNTHETIC)assert.match(await reel.innerText(),/2024–2025/);
      await reel.press("End");
      const [full]=await Promise.all([page.waitForEvent("download"),dlg.locator(".motion-actions button").click()]);
      assert.match(full.suggestedFilename(),/^XPENG-\d{4}(–\d{4})?\.png$/);
      await select.selectOption("quality");
      await shot("quality");
      await select.selectOption("records");
      await shot("records");
      const awards=dlg.locator(".motion-awards summary");
      await awards.click();
      await shot("achievements");
      if(process.env.MOTION_SYNTHETIC){
        assert.ok(await dlg.locator(".motion-award .earned").count()>=5);
        assert.ok(await dlg.locator(".motion-award progress").count()>0);
      }
      await awards.click();
      await dlg.locator("button.motion-record").first().click();
      await dlg.waitFor({state:"detached"});
      assert.equal(await page.evaluate(()=>localStorage.getItem("xpeng-analytics-view-mode")),"protected");
      await page.reload();
      await load();
      assert.equal(await dlg.count(),0);
      if (await strip.locator("button").count()===3) {
        await strip.locator("button").nth(1).click();
        assert.equal(await strip.locator("button").count(),1);
      }
      await page.locator(".settings-trigger:visible").first().click();
      await page.locator("#dashboard-settings .motion-actions button").first().click();
      await dlg.waitFor();
      await page.keyboard.press("Escape");
      await dlg.waitFor({state:"detached"});
      assert.deepEqual(errors,[]);
      console.log(name,mode,"ok");
      await page.context().close();
    }
  }finally{await browser.close();}
}
