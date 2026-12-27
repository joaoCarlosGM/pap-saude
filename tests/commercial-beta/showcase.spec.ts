import {test,expect,type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {randomUUID} from 'node:crypto';
import {db} from '../../src/server/db/client';
import {bootstrapSystemIam} from '../../src/server/iam/bootstrap.service';
import {commercialIdentity} from './fixtures';
import {welcome,incompleteDraft} from '../mission04-e/premium-ui';
import {navigationFingerprint} from '../first-access/login-fixtures';
const errors=new WeakMap<Page,number>();
test.beforeEach(({page})=>{errors.set(page,0);page.on('pageerror',()=>errors.set(page,(errors.get(page)||0)+1));});
test.afterEach(({page})=>expect(errors.get(page)||0).toBe(0));
test.beforeAll(async()=>{expect(new URL(process.env.DATABASE_URL!).pathname).toBe('/pap_beta1_test');await bootstrapSystemIam();});
test.afterAll(()=>db.$disconnect());
test('authorized Commercial explores available Premium modules and paused resources without operational API requests',async({page,context,baseURL})=>{
 const f=await commercialIdentity();await context.addCookies([{name:'pap_session',value:f.token,url:baseURL!}]);await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/comercial');await expect(page.getByLabel('E-mail de login')).toBeVisible();await page.getByRole('link',{name:'Abrir vitrine demonstrativa',exact:true}).click();await expect(page).toHaveURL(/\/vitrine$/);await welcome(page,true);
 const api:string[]=[];page.on('request',r=>{const path=new URL(r.url()).pathname;if(path.startsWith('/api/'))api.push(path);});
 for(const [label,path]of [['Dashboard','dashboard'],['Atendimentos','atendimentos'],['Agenda','agenda'],['Pacientes','pacientes'],['Registro','registro'],['Protocolos','protocolos'],['Ferramentas','ferramentas'],['Configurações','configuracoes']]){await page.getByRole('link',{name:label,exact:true}).click();await expect(page).toHaveURL(new RegExp('/vitrine/'+path+'$'));await expect(page.locator('main h1').first()).toBeVisible();}
 for(const id of ['chat','cursos']){const item=page.locator('[data-tour-coming-soon="'+id+'"]');await expect(item).toContainText('Em breve');await expect(item.locator('a,button,[tabindex]')).toHaveCount(0);}
 for(const path of ['/vitrine/cursos','/vitrine/chat','/vitrine/aprender/pre-natal']){await page.goto(path);await expect(page.locator('[data-showcase-unavailable]')).toContainText('Em breve');await expect(page.getByPlaceholder('Digite sua mensagem...')).toHaveCount(0);}
 await page.goto('/vitrine/protocolos');const audit=await new AxeBuilder({page}).include('[data-vitrine-premium]').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();if(audit.violations.length)console.log('COMMERCIAL_A11Y '+JSON.stringify(audit.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))));expect(audit.violations.map(v=>v.id)).toEqual([]);expect(api).toEqual([]);
 for(const path of ['/vitrine/unknown','/vitrine/pacientes/'+randomUUID(),'/vitrine/aprender/unknown','/api/clinical/patients','/api/courses/me','/api/vitrine/dashboard'])expect((await context.request.get(path,{maxRedirects:0})).status()).toBe(404);
 expect((await context.request.post('/vitrine/registro',{data:{}})).status()).toBe(404);expect((await context.request.get('/api/admin/organizations')).status()).toBe(403);
});
test('demo registration, record, dashboard and reset share memory without changing clinical rows or identity',async({page,context,baseURL})=>{
 const f=await commercialIdentity();await context.addCookies([{name:'pap_session',value:f.token,url:baseURL!}]);await page.setViewportSize({width:1440,height:1000});await page.emulateMedia({reducedMotion:'reduce'});
 const privateMarker='PRIVATE-CLINICAL-'+randomUUID();await db.patient.create({data:{fullName:privateMarker,birthDate:new Date('2000-01-01')}});const before=[await db.patient.count(),await db.encounter.count()],identity=await navigationFingerprint(f.user.id);const api:string[]=[];page.on('request',r=>{const path=new URL(r.url()).pathname;if(path.startsWith('/api/'))api.push(path);});
 await page.goto('/vitrine/registro');await welcome(page,true);await incompleteDraft(page,'Pessoa Sintética Comercial');await expect(page.locator('[data-meows-status]')).toHaveAttribute('data-meows-status','INCOMPLETO');await expect(page.locator('[data-meows-score]')).toHaveAttribute('data-meows-score','—');await page.getByRole('button',{name:'Salvar Registro',exact:true}).click();await expect(page.getByRole('button',{name:'Registro demonstrativo salvo',exact:true})).toBeDisabled();await page.getByRole('link',{name:'Abrir ficha da paciente'}).click();await expect(page).toHaveURL(/\/vitrine\/pacientes\/demo-patient-[1-9][0-9]*$/);await expect(page.getByRole('heading',{name:'Pessoa Sintética Comercial',exact:true})).toBeVisible();await page.getByRole('link',{name:'Dashboard',exact:true}).click();await expect(page.getByText('Pacientes ativas',{exact:true}).locator('..')).toContainText('4');
 await page.getByRole('link',{name:'Configurações',exact:true}).click();await page.getByRole('button',{name:'Restaurar demonstração',exact:true}).click();await page.getByRole('button',{name:'Restaurar dados sintéticos',exact:true}).click();await page.getByRole('link',{name:'Dashboard',exact:true}).click();await expect(page.getByText('Pacientes ativas',{exact:true}).locator('..')).toContainText('3');expect(await page.locator('body').innerText()).not.toContain(privateMarker);expect([await db.patient.count(),await db.encounter.count()]).toEqual(before);expect(await navigationFingerprint(f.user.id)).toBe(identity);expect(api).toEqual([]);await page.screenshot({path:process.env.PAP_COMMERCIAL_ARTIFACTS!+'/showcase-1440-light.png',fullPage:true});
});
test('mobile Premium welcome and six-step tutorial stay within the finite showcase namespace',async({page,context,baseURL})=>{
 const f=await commercialIdentity();await context.addCookies([{name:'pap_session',value:f.token,url:baseURL!}]);await page.setViewportSize({width:375,height:900});await page.emulateMedia({reducedMotion:'reduce',colorScheme:'dark'});await page.goto('/vitrine/pacientes');await page.locator('[data-demo-ready=true]').waitFor({state:'attached'});const welcomeDialog=page.getByRole('dialog',{name:'Bem-vindo ao PAP Saúde'});await expect(welcomeDialog).toContainText('Não insira dados pessoais ou clínicos verdadeiros.');await welcomeDialog.getByRole('button',{name:'Iniciar tutorial guiado'}).click();
 for(let n=1;n<=6;n++){const panel=page.locator('[data-tour-step]');await expect(panel).toBeVisible();await expect(panel).toHaveAttribute('data-tour-ready','true');await expect(panel).toContainText(`Etapa ${n} de 6`);expect(new URL(page.url()).pathname.startsWith('/vitrine/')).toBe(true);await panel.getByRole('button',{name:n===6?'Concluir':'Próximo',exact:true}).click();}
 await expect(page.locator('[data-tour-step]')).toHaveCount(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:process.env.PAP_COMMERCIAL_ARTIFACTS!+'/showcase-375-dark.png',fullPage:true});
});

const h47LocalOrigin = process.env.PAP_H47_LOCAL_ORIGIN;
if (h47LocalOrigin) {
 test('H47 presentation parity between the private fixture and Commercial', async ({ browser, page, context, baseURL }) => {
  test.setTimeout(240_000);
  if (!/^http:\/\/127\.0\.0\.1:[0-9]+$/.test(h47LocalOrigin)) {
   throw Error('H47 parity requires the isolated loopback fixture');
  }
  const output = process.env.PAP_COMMERCIAL_ARTIFACTS!;
  const { capturePresentation, comparePresentation } = await import('./h47-parity');
  const identity = await commercialIdentity();
  await context.addCookies([{ name: 'pap_session', value: identity.token, url: baseURL! }]);
  const isolated = await browser.newContext();
  try {
   const local = await capturePresentation(await isolated.newPage(), h47LocalOrigin, output, 'local');
   const commercial = await capturePresentation(page, baseURL!, output, 'commercial');
   for (const [testPage, origin] of [[page,baseURL!],[await isolated.newPage(),h47LocalOrigin]] as const) {
    await testPage.goto(origin + '/vitrine/registro');
    if (testPage !== page) await welcome(testPage,true);
    await incompleteDraft(testPage,'Pessoa Sintética Paridade');
    await expect(testPage.locator('[data-meows-status]')).toHaveAttribute('data-meows-status','INCOMPLETO');
    await expect(testPage.locator('[data-meows-score]')).toHaveAttribute('data-meows-score','—');
    await testPage.getByRole('button',{name:'Salvar Registro',exact:true}).click();
    await expect(testPage.getByRole('button',{name:'Registro demonstrativo salvo',exact:true})).toBeDisabled();
   }
   comparePresentation(local, commercial);
  } finally {
   await isolated.close();
  }
 });
}

if (process.env.PAP_H47_TEST === '1') {
 test('H47 canonical workspace persists PAP-Gest and denies access across Commercial identities', async ({ page,context,browser,baseURL }) => {
  const owner = await commercialIdentity();
  const other = await commercialIdentity();
  await context.addCookies([{ name:'pap_session',value:owner.token,url:baseURL! }]);
  await page.goto('/vitrine/pacientes');
  await welcome(page,true);
  await page.getByRole('button',{name:'Cadastrar nova gestante'}).click();
  await page.getByLabel('Nome sintético').fill('Gestante Sintética H47');
  await page.getByLabel('Documento fictício98…').fill('98000000000');
  await page.getByLabel('Confirmo que são dados inteiramente sintéticos.').check();
  await page.getByRole('button',{name:'Salvar gestante sintética'}).click();
  await expect(page.getByText('PAP-Gest emitida.',{exact:true})).toBeVisible();
  await page.getByRole('link',{name:'Abrir prontuário e Documentos'}).click();
  await page.getByRole('button',{name:'Visualizar PAP-Gest',exact:true}).click();
  await page.getByRole('button',{name:'Verso',exact:true}).click();
  await expect(page.getByAltText('Verso da PAP-Gest')).toBeVisible();
  const pdf = await page.getByRole('link',{name:'Baixar PDF',exact:true}).getAttribute('href');
  expect(pdf).toMatch(/^\/api\/showcase-state\/cartao\//);
  const ownDownload = await context.request.get(pdf!);
  expect(ownDownload.status()).toBe(200);
  const syntheticPdf = await ownDownload.body();
  expect(syntheticPdf.subarray(0,5).toString()).toBe('%PDF-');
  const independent = await browser.newContext({extraHTTPHeaders:{
    'x-pap-beta-proxy-token':process.env.PAP_COMMERCIAL_TEST_PROXY!,
    'x-pap-test-client-ip':'2001:db8::c3',
  }});
  try {
   await independent.addCookies([{ name:'pap_session',value:other.token,url:baseURL! }]);
   expect((await independent.request.get(new URL(pdf!,baseURL).toString())).status()).toBe(404);
  } finally { await independent.close(); }
  await page.reload();
  await expect(page.getByRole('heading',{name:'Gestante Sintética H47',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Adicionar documento',exact:true}).click();
  await page.getByLabel('PDF sintético da paciente').setInputFiles({
   name:'Cartao sintetico.pdf', mimeType:'application/pdf', buffer:syntheticPdf,
  });
  await page.getByLabel('Confirmo que o PDF não contém identificação pessoal ou dados clínicos reais.').check();
  const upload = page.waitForResponse(response =>
   response.url().endsWith('/api/showcase-state') && response.request().headers()['content-type'] === 'application/pdf');
  await page.getByRole('button',{name:'Enviar PDF privado',exact:true}).click();
  expect((await upload).status()).toBe(200);
  await expect(page.getByRole('heading',{name:'Cartao sintetico.pdf',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Revogar',exact:true}).click();
  await page.getByRole('button',{name:'Confirmar revogação',exact:true}).click();
  await expect(page.getByText('PAP-Gest revogada.',{exact:true})).toBeVisible();
  expect((await context.request.get(pdf!)).status()).toBe(404);
 });
}

if (process.env.PAP_H47_TEST === '1') {
 test('H47 canonical presentation is identical in independent synthetic workspaces', async ({ browser, page, context, baseURL }) => {
  test.setTimeout(240_000);
  const first = await commercialIdentity(), second = await commercialIdentity();
  await context.addCookies([{ name:'pap_session',value:first.token,url:baseURL! }]);
  const independent = await browser.newContext({ extraHTTPHeaders: {
   'x-pap-beta-proxy-token':process.env.PAP_COMMERCIAL_TEST_PROXY!,
   'x-pap-test-client-ip':'2001:db8::c3',
  } });
  try {
   await independent.addCookies([{ name:'pap_session',value:second.token,url:baseURL! }]);
   const {capturePresentation,comparePresentation} = await import('./h47-parity');
   const output = process.env.PAP_COMMERCIAL_ARTIFACTS!;
   const left = await capturePresentation(page,baseURL!,output,'first');
   const peer = await independent.newPage();
   let peerErrors = 0;
   peer.on('pageerror', () => { peerErrors++; });
   const right = await capturePresentation(peer,baseURL!,output,'second');
   expect(peerErrors, 'Unhandled application errors in the second workspace').toBe(0);
   comparePresentation(left,right);
  } finally { await independent.close(); }
 });
}
