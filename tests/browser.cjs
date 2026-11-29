const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdir, readFile, stat } = require('node:fs/promises');
const { join } = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = join(__dirname, '..');
const viewport = { width:1280, height:720 };

async function main() {
  const { createGameServer } = await import('../serve.ts');
  const server = createGameServer().listen(0, '127.0.0.1');
  let browser;
  try {
    await once(server, 'listening');
    const origin = `http://127.0.0.1:${server.address().port}`;
    browser = await chromium.launch({args:['--no-sandbox','--disable-gpu']});
    const page = await browser.newPage({viewport,deviceScaleFactor:1,reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', e=>errors.push(String(e)));
    page.on('response', r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
    await page.route('**/*', route=>{
      if (!route.request().url().startsWith(origin+'/')) {
        errors.push('Nonlocal request '+route.request().url());
        return route.abort();
      }
      return route.continue();
    });
    const text = id => page.locator('#'+id).textContent();
    if (process.argv.includes('--test')) {
      await page.goto(origin,{waitUntil:'load'});
      await page.locator('#route-book').waitFor({state:'visible'});
      await page.locator('#blank').click();
      assert.equal(await text('stock'),'0/160');
      const world=await page.locator('#world').boundingBox();
      const xy=(x,y)=>[world.x+x*world.width/32,world.y+y*world.height/13.35];
      const a=xy(7.5,6.65),b=xy(10.5,6.65);
      await page.mouse.move(...a);await page.mouse.down();await page.mouse.move(...b,{steps:4});await page.mouse.up();
      assert.equal(await text('stock'),'5/160','drag places a larch deck');
      await page.keyboard.press('2');
      await page.locator('[data-material=alloy]').click();
      await page.mouse.click(...a);await page.mouse.click(...xy(9,4.15));
      const edited=await text('stock');assert.equal(edited,'11/160','click-click places alloy brace');
      await page.keyboard.press('Control+z');assert.equal(await text('stock'),'5/160');
      await page.keyboard.press('Control+Shift+Z');assert.equal(await text('stock'),edited);
      await page.locator('#save').click();
      await page.keyboard.press('6');await page.mouse.click(...xy(8.5,6.65));assert.equal(await text('stock'),'6/160');
      await page.locator('#load-file').click();assert.equal(await text('stock'),edited);
      await page.keyboard.press('.');assert.equal(await text('test-label'),'Resume');assert.equal(await text('time'),'00.01 s');
      await page.keyboard.press('t');assert.equal(await text('speed'),'¼×');
      await page.keyboard.press('h');assert.equal(await text('stress'),'HEAT OFF');
      await page.keyboard.press('r');assert.equal(await text('mode'),'ASSEMBLY');assert.equal(await text('stock'),edited);
      await page.keyboard.press('t');
      await page.locator('#routes').click();await page.locator('#sample').click();
      await page.keyboard.press('Space');
      await page.locator('#receipt').waitFor({state:'visible', timeout:10000});
      assert.equal(await text('receipt-heading'),'Mail delivered.');assert.equal(await text('stars'),'★★★');
      await page.locator('#revise').click();assert.equal(await text('mode'),'ASSEMBLY');
      await page.locator('#routes').click();await page.locator('[data-route=free]').click();
      assert.equal(await text('route-name'),'Open Cut');
      await page.locator('#audio').click();assert.equal(await text('audio'),'Sound on');
      await page.locator('#audio').click();assert.equal(await text('audio'),'Sound off');
      console.log('Chromium controls: placement, material, undo/redo, erase, save/load, step, speed, heat, rewind, mission stars, route switch and audio toggle passed.');
    }
    if (!process.argv.includes('--test') || process.argv.includes('--shots')) {
      const specs=JSON.parse(await readFile(join(root,'shots.json'),'utf8'));
      const dest=process.env.SHOT_DIR || join(root,'screenshots');
      await mkdir(dest,{recursive:true});
      for (const spec of specs) {
        if(process.argv[2]?.startsWith('?')) {
          if(!spec.name.startsWith('1-'))continue;
          spec.query=process.argv[2];
        }
        const file=join(dest,spec.name);
        await page.goto(origin+'/'+spec.query,{waitUntil:'load'});
        await page.waitForFunction(()=>document.querySelector('#world').getContext('2d').getImageData(0,0,1,1).data[0]>0);
        await page.screenshot({type:'jpeg',quality:91,path:file});
        const {size}=await stat(file);assert.ok(size<=256*1024,`${file} exceeded screenshot cap`);
        console.log(`${spec.name} — ${size} bytes — ${await text('mode')} — ${await text('time')}`);
      }
    }
    assert.deepEqual(errors,[]);
  } finally {
    try { await browser?.close(); } finally { server.close(); }
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
