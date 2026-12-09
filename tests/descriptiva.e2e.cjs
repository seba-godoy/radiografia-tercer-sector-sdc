"use strict";
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const {spawn}=require("node:child_process");
const fs=require("node:fs");
const BASE=process.env.DESCRIPTIVA_BASE||"http://127.0.0.1:8770/preview/descriptiva/index.html";
const OUT="preview/descriptiva/test-results";
const data=JSON.parse(fs.readFileSync("analisis/px-r1-2b-attribution-31p-147links-v1.json","utf8"));
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));

(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const server=process.env.DESCRIPTIVA_BASE?null:spawn("python3",["-m","http.server","8770","--bind","127.0.0.1"],{stdio:"ignore"});
 let browser;
 const passed=[];
 try {
  for(let i=0;i<40;i++){try{if((await fetch(BASE)).ok)break}catch{}await pause(100);}
  browser=await chromium.launch({headless:true,args:["--no-sandbox"],...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("response",r=>{if(r.url().startsWith(new URL(BASE).origin)&&r.status()>=400)errors.push(r.status()+" "+r.url());});
  await page.goto(BASE,{waitUntil:"networkidle"});
  assert.equal(await page.locator(".pain-row").count(),31);
  assert.equal(await page.locator(".h1-topic-card").count(),7);
  assert.deepEqual(await page.locator(".subnav a").allTextContents(),["Problemas documentados","Métodos y fuentes"]);
  assert.doesNotMatch(await page.locator("main").innerText(),/oportunidades con IA|análisis en desarrollo|próxima etapa/i);
  assert.equal(await page.locator(".stage-card").count(),0);
  assert.equal(await page.locator(".h1-coverage").isVisible(),false);
  await page.screenshot({path:OUT+"/escritorio.png",fullPage:true});
  passed.push("entrada directa, dos accesos, siete temas y 31 problemas");

  // Recorre el catálogo completo y compara los textos contra el dataset original.
  for(const problem of data.problems){
   await page.locator('[data-problem="'+problem.problem_id+'"]').click();
   const findings=data.findings.filter(f=>f.problem_id===problem.problem_id);
   assert.equal(await page.locator(".evidence-item").count(),findings.length,problem.problem_id);
   for(const f of findings)assert.equal(await page.locator('[data-finding="'+f.finding_id+'"]>p').first().textContent(),f.finding_text);
   const headings=await page.locator(".drawer>section>h3").allTextContents();
   assert.deepEqual(headings,["¿En qué consiste el problema?","¿Qué evidencia encontramos?","¿A quiénes se refiere?"]);
   assert.equal(await page.locator(".drawer>.edition-details").getAttribute("open"),null);
   await page.keyboard.press("Escape");
   assert.equal(await page.locator('[data-problem="'+problem.problem_id+'"]').evaluate(el=>el===document.activeElement),true);
  }
  passed.push("31 fichas y 245 hallazgos íntegros; orden de lectura y retorno de foco");

  await page.locator('[data-topic="T02"]').click();
  assert.equal(await page.locator(".pain-row").count(),7);
  await page.locator("#problem-search").fill("zzzzsinresultado");
  await page.waitForTimeout(300);
  assert.equal(await page.locator(".empty").count(),1);
  await page.locator("[data-reset]").click();
  assert.equal(await page.locator(".pain-row").count(),31);
  await page.selectOption("#scope-top","fundaciones");
  assert.deepEqual(await page.locator(".band-card b").allTextContents(),["6","13","12"]);
  await page.locator("#show-context").uncheck();
  assert.equal(await page.locator(".pain-row").count(),19);
  await page.locator("#show-context").check();
  await page.selectOption("#layer-select","directa");
  assert.equal(await page.locator(".pain-row").count(),6);
  await page.selectOption("#layer-select","todas");
  passed.push("filtros, búsqueda vacía reversible y atribución Fundaciones 6/13/12");

  await page.locator('[data-problem="P20"]').click();
  assert.match(await page.locator('[data-finding="P20__F03__01"] .h1-finding-scope').innerText(),/62% corresponde a la muestra conjunta/);
  assert.match(await page.locator('[data-finding="P20__F03__01"] a').first().getAttribute("href"),/#page=22$/);
  await page.locator('[data-dlayer="directa"]').click();
  assert.equal(await page.locator(".evidence-item").count(),0);
  await page.locator('[data-dlayer="todas"]').click();
  await page.locator('[data-mf-go-source="F03"]').click();
  assert.match(page.url(),/preview\/descriptiva\/index.html\?.*vista=fuentes/);
  assert.equal(await page.locator("#mf-detail-title").count(),1);
  assert.equal(await page.locator(".mf-method-card").count(),1);
  assert.equal(await page.locator(".mf-source-row").count(),26);
  await page.reload({waitUntil:"networkidle"});
  await page.locator("[data-mf-return]").click();
  assert.equal(await page.locator(".drawer").count(),1);
  assert.match(page.url(),/p=P20/);
  await page.reload({waitUntil:"networkidle"});
  assert.equal(await page.locator(".drawer").count(),1);
  await page.keyboard.press("Escape");
  passed.push("P20: población mixta, PDF p.22, fuente, recarga y regreso a ficha");

  await page.locator('.subnav [data-go="metodos"]').click();
  await page.locator("#mf-search").fill("zzzzsinresultado");
  await page.waitForTimeout(300);
  assert.equal(await page.locator(".mf-no-results").count(),1);
  await page.locator("[data-mf-reset]").click();
  assert.equal(await page.locator(".mf-source-row").count(),26);
  const download=page.waitForEvent("download");
  await page.locator("[data-mf-export]").click();
  assert.equal(fs.readFileSync(await (await download).path(),"utf8").split("\r\n").filter(Boolean).length,27);
  await page.screenshot({path:OUT+"/fuentes-escritorio.png",fullPage:true});
  await page.locator('.subnav [data-go="problemas"]').click();
  passed.push("banco de 26 fuentes: búsqueda, restablecer y exportación CSV");

  for(const width of [390,320]){
   await page.setViewportSize({width,height:844});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"overflow "+width);
   await page.locator('[data-problem="P48"]').click();
   assert.match(await page.locator(".edition-audience").innerText(),/protección|programas|fundacion/i);
   assert.equal(await page.locator('[data-source="F26"] .h1-relation-tag').innerText(),"Indicio indirecto");
   const box=await page.locator(".drawer").boundingBox();
   assert.ok(box.x>=0&&box.x+box.width<=width+1);
   await page.screenshot({path:OUT+"/P48-"+width+".png"});
   await page.keyboard.press("Escape");
   await page.screenshot({path:OUT+"/movil-"+width+".png",fullPage:true});
   await page.locator('.subnav [data-go="metodos"]').click();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"overflow fuentes "+width);
   await page.locator('.subnav [data-go="problemas"]').click();
  }
  passed.push("320/390 px: mapa, fuente y P48 legibles sin desborde horizontal");
  await page.locator('[data-problem="P54"]').click();
  await page.locator(".drawer>.edition-details>summary").click();
  assert.match(await page.locator(".h1-drawer-profile").innerText(),/ND/);
  await page.keyboard.press("Escape");
  await page.goto(BASE+"?p=P99&scope=incorrecto",{waitUntil:"networkidle"});
  assert.equal(await page.locator(".drawer").count(),0);
  assert.equal(await page.locator(".pain-row").count(),31);
  assert.deepEqual(errors,[]);
  passed.push("ND preservado, enlace inválido recuperable y cero errores de página/recursos");
  console.log("DESCRIPTIVA PASS: "+passed.length+" bloques\n"+passed.join("\n"));
 } finally {if(browser)await browser.close();if(server)server.kill("SIGTERM");}
})().catch(e=>{console.error(e);process.exitCode=1;});
