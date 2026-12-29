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
    const output=process.env.R03_AUDIT_DIR??'.test-audit/r32'
    await mkdir(output,{recursive:true})
    await page.screenshot({path:output+'/selecao.png'})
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
    const operationId=crypto.randomUUID()
    const issue=await context.request.post(endpoint,{headers:{origin},data:{
      kind:'issue',generation:old.generation,operationId,patientId:old.state.patients[0].id,
    }})
    assert.equal(issue.status(),200)
    const url=endpoint+'/cartao/'+operationId
    const original=await context.request.get(url)
    assert.equal(original.status(),200)
    assert.equal(original.headers()['content-type'],'image/png')
    assert.equal((await original.body()).subarray(1,4).toString(),'PNG')
    await switcher.click()
    await page.getByRole('button',{name:'UBS Sintética Beta'}).click()
    await expect(switcher).toContainText('Beta',{timeout:60000})
    const current=await read()
    assert.notEqual(current.generation,old.generation)
    const foreign=await context.request.get(url)
    assert.equal(foreign.status(),404)
    assert.equal((await foreign.body()).length,0)
    const stale=await context.request.post(endpoint,{headers:{origin},data:{
      kind:'registration',operationId:crypto.randomUUID(),generation:old.generation,
      data:{...old.state.encounters[0].registration,nivelConsciencia:'ALERT'},
    }})
    assert.equal(stale.status(),409)
    assert.deepEqual(await read(),current)
    await switcher.click()
    await page.getByRole('button',{name:'UBS Sintética Alfa'}).click()
    await expect(switcher).toContainText('Alfa',{timeout:60000})
    const restored=await context.request.get(url)
    assert.equal(restored.status(),200)
    assert.deepEqual(await restored.body(),await original.body())
    assert.deepEqual(errors,[])
    console.log('PASS R32 Chromium 375px, Enter, two units, same PNG URL 200/404/200 and byte equality, stale request 409, unchanged destination, no pageerrors')
  } finally {await browser.close()}
}
run().finally(()=>db.$disconnect())
