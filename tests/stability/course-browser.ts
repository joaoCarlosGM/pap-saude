import {chromium,expect} from '@playwright/test'
import {mkdir} from 'node:fs/promises'
import {r03CourseLab} from '../../src/lib/r03-lab'
import assert from 'node:assert/strict'

export async function viewCompletion(token:string,role:'commercial'|'professional',id:string){
 assert.ok(r03CourseLab())
 const origin='http://127.0.0.1:3860'
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
 try{
  const context=await browser.newContext({locale:'pt-BR'})
  await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
  await context.addCookies([{name:'pap_session',value:token,url:origin,httpOnly:true}])
  await context.addInitScript(()=>sessionStorage.setItem('pap.vitrine.premium.welcome.v2','seen'))
  const page=await context.newPage()
  let errors=0
  page.on('pageerror',()=>errors++)
  page.on('response',r=>{if(r.status()>=400 && r.url().includes('/api/courses/')) errors++})
  await page.goto(origin+'/vitrine/cursos')
  const href='/vitrine/aprender/'+id
  await expect(page.locator('a[href="'+href+'"]')).toBeVisible({timeout:15000})
  await page.goto(origin+href)
  await expect(page.locator('[data-learning-player]')).toBeVisible({timeout:15000})
  await page.reload()
  await page.getByRole('button',{name:'Consultar certificado sintético'}).click({timeout:12000})
  const certificate=page.getByRole('region',{name:'Certificado sintético'})
  await expect(certificate).toContainText('Sem validade externa ou habilitação clínica')
  await mkdir('.test-audit/certificates',{recursive:true})
  await certificate.screenshot({path:'.test-audit/certificates/'+role+'.png'})
  assert.equal(errors,0)
  console.log('PASS',role,'catalog, player reload and synthetic certificate')
 }finally{await browser.close()}
}
