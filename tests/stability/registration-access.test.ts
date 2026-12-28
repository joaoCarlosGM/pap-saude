import assert from 'node:assert/strict'
import { test } from 'node:test'
import { actor, setup } from './fixture'
import { db } from '../../src/server/db/client'
import { clinicalRegistrationService as registrations } from '../../src/server/clinical-registration/registration.service'
import { Client } from "pg"
import { requireWorkspaceSession, withWorkspaceSession } from '../../src/server/demo/clinical-workspace'
import { coursePermission } from '../../src/server/courses/context'

test('P01 active sessions must retain registration rights and an active institutional chain', async t => {
  await setup()
  t.after(() => db.$disconnect())
  const pro = await actor()
  const other = await actor()
  const sales = await actor('COMMERCIAL')
  const workspace = () => requireWorkspaceSession(pro.session.token)
  const status = () => registrations.status(pro.identity)
  const denied = async () => {
    await assert.rejects(status(), {code:'ACCESS_DENIED'})
    await assert.rejects(workspace(), {status:403})
  }
  assert.equal((await status()).status, 'NOT_FOUND')
  assert.equal((await workspace()).userId, 'clinical:'+pro.unit.id+':'+pro.user.id)
  await assert.rejects(registrations.status({...pro.identity,organizationId:other.unit.id}), {code:'ACCESS_DENIED'})
  await assert.rejects(registrations.status(sales.identity), {code:'ACCESS_DENIED'})
  const grant = await db.rolePermission.findFirstOrThrow({where:{role:{key:'PROFESSIONAL'},permission:{key:'pregnancy.create'}}})
  await db.rolePermission.delete({where:{roleId_permissionId:grant}})
  try { await denied() } finally { await db.rolePermission.create({data:grant}) }
  await db.$transaction(tx=>coursePermission(tx,pro.user.id,'course.progress.own.read',pro.unit.id))
  const city = {id:pro.unit.parentId!}
  await db.organization.update({where:city,data:{isActive:false}})
  try {
    await denied()
    await assert.rejects(db.$transaction(tx=>coursePermission(tx,pro.user.id,'course.progress.own.read',pro.unit.id)),{code:'COURSE_SCOPE_UNAVAILABLE'})
  } finally { await db.organization.update({where:city,data:{isActive:true}}) }
  await assert.rejects(db.organization.update({where:{id:pro.unit.id},data:{parentId:null}}),
    /23514.*Invalid or missing organization parent/)
  assert.equal((await db.organization.findUniqueOrThrow({where:{id:pro.unit.id}})).parentId,city.id)
  assert.equal((await status()).status,'NOT_FOUND')
  const client = new Client({connectionString:process.env.DATABASE_URL,lock_timeout:300})
  await client.connect()
  try {
    const suspend = () => client.query('UPDATE memberships SET status=$1 WHERE "userId"=$2 AND "organizationId"=$3',
      ['SUSPENDED',pro.user.id,pro.unit.id])
    const before = await workspace()
    await assert.rejects(withWorkspaceSession(pro.session.token,async()=>assert.fail('wrong subject'),sales.user.id),{status:403})
    await withWorkspaceSession(pro.session.token,async () => {
      await assert.rejects(suspend(),{code:'55P03'})
    },before.userId)
    assert.equal((await suspend()).rowCount,1)
    await assert.rejects(withWorkspaceSession(pro.session.token,async()=>assert.fail('stale grant'),before.userId),{status:403})
  } finally { await client.end() }
  await db.membership.update({where:{userId_organizationId:{userId:pro.user.id,organizationId:pro.unit.id}},data:{status:'SUSPENDED'}})
  await denied()
})
