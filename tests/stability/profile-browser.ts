import {chromium,expect} from '@playwright/test'
import {actor,setup} from './fixture'
import {db} from '../../src/server/db/client'
import {localClinicalLab} from '../../src/lib/r03-lab'
import {requireWorkspaceSession} from '../../src/server/demo/clinical-workspace'
import assert from 'node:assert/strict'

async function run(){
  assert.ok(localClinicalLab())
  await setup()
  const origin='http://127.0.0.1:3118'
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
  try{
    for(const role of ['COMMERCIAL','PROFESSIONAL'] as const){
      const a=await actor(role)
      const prior=await requireWorkspaceSession(a.session.token)
      const context=await browser.newContext({locale:'pt-BR'})
      await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
      await context.addCookies([{name:'pap_session',value:a.session.token,url:origin,httpOnly:true}])
      await context.addInitScript(()=>sessionStorage.setItem('pap.vitrine.premium.welcome.v2','seen'))
      const page=await context.newPage()
      page.setDefaultTimeout(40000)
      let errors=0
      page.on('pageerror',()=>errors++)
      await page.goto(origin+'/vitrine/configuracoes')
      const unit=page.locator('#demo-unit')
      const value='Unidade Sintética '+role
      await expect(unit).toBeEnabled({timeout:20000})
      await unit.fill(value)
      const posted=page.waitForResponse(r=>r.url()===origin+'/api/showcase-state'&&r.request().method()==='POST')
      await page.getByRole('button',{name:'Salvar alterações demonstrativas'}).click()
      assert.equal((await posted).status(),200)
      await expect(page.getByText('Perfil salvo.',{exact:true})).toBeVisible({timeout:15000})
      await page.reload()
      await expect(unit).toBeEnabled({timeout:20000})
      await expect(unit).toHaveValue(value,{timeout:15000})
      assert.deepEqual(await requireWorkspaceSession(a.session.token),prior)
      assert.equal(errors,0)
      console.log('PASS R26 edit, reload, retained IAM scope',role)
      await context.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e.name,e.stack?.split('\n').filter((l:string)=>l.includes('profile-browser.ts')));process.exitCode=1}).finally(()=>db.$disconnect())
