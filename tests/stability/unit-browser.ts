import assert from 'node:assert/strict'
import {chromium,expect} from '@playwright/test'
import {actor,setup} from './fixture'
import {db} from '../../src/server/db/client'
import {assignSystemRole} from '../../src/server/iam/role-assignment.service'
import {localClinicalLab} from '../../src/lib/r03-lab'
import {mkdir} from 'node:fs/promises'

const origin='http://127.0.0.1:3118'
async function run(){
  assert.ok(localClinicalLab())
  await setup()
  const a=await actor(), b=await actor()
  await db.organization.update({where:{id:a.unit.id},data:{name:'UBS Sintética Alfa'}})
  await db.organization.update({where:{id:b.unit.id},data:{name:'UBS Sintética Beta'}})
  await db.membership.create({data:{userId:a.user.id,organizationId:b.unit.id,status:'ACTIVE'}})
  await assignSystemRole({userId:a.user.id,roleKey:'PROFESSIONAL',organizationId:b.unit.id})
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'})
  try{
    const context=await browser.newContext({viewport:{width:375,height:820}})
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort())
    await context.addCookies([{name:'pap_session',value:a.session.token,url:origin,httpOnly:true}])
    await context.addInitScript(()=>sessionStorage.setItem('pap.vitrine.premium.welcome.v2','seen'))
    const page=await context.newPage()
    const errors:Error[]=[]
    page.on('pageerror',error=>errors.push(error))
    page.setDefaultTimeout(60000)
    await page.goto(origin+'/vitrine/dashboard')
    const alfa=page.getByRole('button',{name:'UBS Sintética Alfa'})
    await alfa.waitFor()
    await expect(alfa).toBeEnabled({timeout:60000})
    await mkdir('.test-audit/r32',{recursive:true})
    await page.screenshot({path:'.test-audit/r32/selecao.png'})
    await alfa.focus()
    await page.keyboard.press('Enter')
    const switcher=page.getByRole('link',{name:/Trocar UBS/})
    await expect(switcher).toContainText('Alfa',{timeout:60000})
    const endpoint=origin+'/api/showcase-state'
    const read=async()=>{
      const response=await context.request.get(endpoint)
      assert.equal(response.status(),200)
      return response.json()
    }
    const old=await read()
    await switcher.click()
    await page.getByRole('button',{name:'UBS Sintética Beta'}).click()
    await expect(switcher).toContainText('Beta',{timeout:60000})
    const current=await read()
    assert.notEqual(current.generation,old.generation)
    const stale=await context.request.post(endpoint,{headers:{origin},data:{
      kind:'registration',operationId:crypto.randomUUID(),generation:old.generation,
      data:{...old.state.encounters[0].registration,nivelConsciencia:'ALERT'},
    }})
    assert.equal(stale.status(),409)
    assert.deepEqual(await read(),current)
    assert.deepEqual(errors,[])
    console.log('PASS R32 Chromium 375px, Enter, two units, stale request 409, unchanged destination, no pageerrors')
  } finally {await browser.close()}
}
run().finally(()=>db.$disconnect())
