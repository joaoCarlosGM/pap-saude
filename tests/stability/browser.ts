import {chromium,expect,type Page,type Locator} from "@playwright/test";
import {AxeBuilder} from "@axe-core/playwright";
import {mkdir} from "node:fs/promises";
import {db} from "../../src/server/db/client";
import {actor,setup} from "./fixture";
import {spawn} from "node:child_process";
import {randomBytes} from "node:crypto";
import {once} from "node:events";

const origin="http://127.0.0.1:3118";
const before=process.argv.includes("--baseline");
const commercial=before;
const proxyToken=randomBytes(24).toString("hex");
let folder=".test-audit/before";
async function capture(page:Page,area:Locator,key:string) {
  await area.scrollIntoViewIfNeeded();
  await expect(area).toBeVisible();
  expect(await area.evaluate(e=>e.scrollWidth-e.clientWidth)).toBeLessThanOrEqual(1);
  await area.screenshot({path:folder+"/"+key+".png",animations:"disabled"});
}
async function journey(page:Page,width:number) {
  const requests:string[]=[];
  page.on("request",r=>requests.push(new URL(r.url()).pathname));
  const click=(name:string)=>page.getByRole("button",{name,exact:true}).click();
  const next=()=>click("Próximo →");
  await page.goto(origin+"/vitrine/registro");
  {
    await page.locator("[data-demo-ready=true]").waitFor({state:"attached"});
    await page.keyboard.press("Tab");
    expect(await page.evaluate(()=>document.activeElement!==document.body)).toBe(true);
    await click("Cadastro manual");
    await page.getByLabel("CPF sintético",{exact:true}).fill("98000000413");
  }
  await page.locator("#patient-name").fill("Gestante Sintética R02");
  await page.locator("#birth-date").fill("1995-11-01");
  await next();
  {
    await click("Por DUM");
    await page.getByLabel("DUM desconhecida").check();
  }
  await next();
  for(const [id,value] of Object.entries({"pa-sistolica":"120","pa-diastolica":"80","frequencia-cardiaca":"90","frequencia-respiratoria":"16","saturacao-o2":"98"}))
    await page.locator("#"+id).fill(value);
  await page.locator("#nivel-consciencia").selectOption("alerta");
  {
    await page.locator("#oxygen-mode").selectOption("air");
    await page.locator("#temperatura").fill("37.55");
    await expect(page.locator("[data-live-meows]")).toHaveAttribute("data-live-meows","INVALIDO");
    await capture(page,page.locator("[data-live-meows]"),"erro-"+width);
  }
  await page.locator("#temperatura").fill("37.5");
  await capture(page,page.locator("[data-live-meows]"),"entrada-"+width);
  await next();
  await click("Ver Resultado →");
  {
    const box=page.locator("[data-meows-status]");
    if(!before) await expect(box).toHaveAttribute("data-meows-score","—");
    await capture(page,box,"demo-"+width);
    const audit=await new AxeBuilder({page}).include("[data-meows-status]").withRules(["color-contrast"]).analyze();
    expect(audit.violations).toHaveLength(0);
    await page.getByRole("combobox",{name:"Conduta e encaminhamento",exact:true}).selectOption("ubs");
    await page.getByRole("combobox",{name:"Desfecho da consulta",exact:true}).selectOption("retorno");
    await click("Salvar Registro");
    await expect(page.getByText("Registro demonstrativo salvo",{exact:true})).toBeVisible();
    expect(requests).toContain("/api/showcase-state");
    expect(requests.filter(p=>p.startsWith("/api/clinical"))).toEqual([]);
    await page.reload();
    const response=await page.request.get(origin+"/api/showcase-state",commercial?{headers:{"x-pap-beta-proxy-token":proxyToken}}:{});
    expect(response.status()).toBe(200);
    const state=(await response.json()).state;
    const visit=state.encounters.at(-1);
    expect(visit.registration.temperatura).toBe("37.5");
    if(!before){
      expect(visit.assessment.serverStatus).toBe("POLICY_UNRESOLVED");
      expect(visit.assessment.protocolVersion).toBe("1.0-draft");
      expect(visit.score).toBeNull();
      expect((await page.request.get(origin+"/api/clinical/patients")).status()).toBe(404);
    }
    await page.locator("[data-demo-ready=true]").waitFor({state:"attached"});
  }
  if(!before){
    for(const section of ['dashboard','pacientes','atendimentos','agenda','protocolos','ferramentas','configuracoes','ajuda','cursos']){
      const result=await page.goto(origin+'/vitrine/'+section)
      expect(result?.status()).toBe(200)
      expect(new URL(page.url()).pathname).toBe('/vitrine/'+section)
      await page.locator('[data-demo-ready=true]').waitFor({state:'attached'})
      await page.evaluate(()=>document.fonts.ready.then(()=>true))
      await page.screenshot({path:folder+'/'+section+'-'+width+'.png',animations:'disabled'})
      const controls=await page.locator('button,input,select,a[href]').count()
      expect(controls).toBeGreaterThan(0)
      console.log('SURFACE',folder,section,width,controls)
    }
  }
  console.log("OK",folder,width);
}

async function main(){
  await setup();
  if(commercial){
    const password=process.env.R02_TEST_PASSWORD;
    if(!password || !/^[a-f0-9]{48}$/.test(password)) throw Error("Senha descartável H47 necessária");
    Object.assign(process.env,{
      PAP_ADMIN_BETA_ONLY:"1",PAP_BETA_COMMERCIAL_ENABLED:"1",PAP_H47_SYNTHETIC_ENABLED:"1",
      PAP_ADMIN_BETA_PROXY_TOKEN:proxyToken,PAP_H47_DATABASE_URL_FILE:"",
      PAP_H47_DATABASE_URL:"postgresql://pap_h47_runtime:"+password+"@127.0.0.1:25443/pap_h47_showcase"
    });
  } else if(process.env.PAP_R03_LAB!=="1") {
    throw Error("Use ambiente local limpo");
  }
  await mkdir(folder,{recursive:true});
  const server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p","3118"],{stdio:["ignore","pipe","inherit"]});
  try {
    await Promise.race([once(server,"exit").then(()=>{throw Error("Servidor local indisponível")}),
      new Promise<void>(resolve=>server.stdout.on("data",data=>{if(String(data).includes("Ready"))resolve()}))]);
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium",args:["--no-sandbox"]});
    try {
      for(const demo of commercial?[true]:[true,false]) for(const width of [1440,768,375]){
        folder=".test-audit/"+(before?"before":demo?"commercial":"professional");
        await mkdir(folder,{recursive:true});
        const user=await actor(demo?"COMMERCIAL":"PROFESSIONAL");
        const context=await browser.newContext({viewport:{width,height:960},locale:"pt-BR",reducedMotion:"reduce"});
        await context.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue(commercial?{headers:{...route.request().headers(),"x-pap-beta-proxy-token":proxyToken}}:{}):route.abort());
        await context.addCookies([{name:"pap_session",value:user.session.token,url:origin,httpOnly:true}]);
        await context.addInitScript(()=>sessionStorage.setItem("pap.vitrine.premium.welcome.v2","seen"));
        await context.tracing.start({screenshots:false,snapshots:false,sources:false});
        const page=await context.newPage();
        let pageErrors = 0;
        page.on('pageerror', () => { pageErrors++; });
        await page.clock.setFixedTime(new Date("2026-12-08T15:00:00Z"));
        page.setDefaultTimeout(25000);
        try{await journey(page,width);expect(pageErrors).toBe(0)}
        catch(error){console.error(new URL(page.url()).pathname);throw error}
        finally{await context.tracing.stop({path:folder+"/private-"+width+".zip"});await context.close()}
      }
    } finally {await browser.close()}
  } finally {server.kill()}
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
