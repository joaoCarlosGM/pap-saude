import {workspaceCommit} from './workspace-commit'
import { lockCourseActorRows, lockCourseScope } from '../courses/transaction-locks'
import { InvalidSessionError, ExpiredSessionError, RevokedSessionError, InactiveSessionUserError } from '../auth/session.errors'
import { requireRegistrationAccess } from '../iam/registration-access'
import { AccessDeniedError } from '../iam/authorization.errors'
import { validateSession } from '../auth/session.service'
import { requireOperationalMfa, OperationalMfaRequiredError } from '../auth/operational-mfa.service'
import { getEffectiveAccessProfile } from '../iam/effective-access-profile.service'
import { db } from '../db/client'
import { CommercialAccessError, CommercialMfaRequiredError, authorizeCommercialActor } from './commercial-access.service'

import {localClinicalLab} from '../../lib/r03-lab'
export {localClinicalLab}

// A lab-only subject, never a commercial role assignment or a patient identifier.
// The caller cannot select the store, user or health unit through a header or URL.
export async function requireWorkspaceSession(token: string | undefined) {
  return withWorkspaceSession(token, async subject => subject)
}

type Unit = {id:string; name:string}
type Subject = {userId: string; displayName: string; unit?:Unit; multipleUnits?:boolean}
export class UnitChoiceRequired extends CommercialAccessError {
  constructor(readonly units:Unit[]) { super(403) }
}

export async function selectWorkspaceUnit(token:string|undefined, unitId:string) {
  if (!localClinicalLab() || !unitId || unitId.length>128) throw new CommercialAccessError(403)
  await resolveWorkspace(token,async()=>undefined,undefined,unitId)
}

export async function workspaceUnits(token:string|undefined) {
  if (!localClinicalLab()) throw new CommercialAccessError(403)
  try {
    await resolveWorkspace(token,async()=>undefined,undefined,null)
  } catch (error) {
    if (error instanceof UnitChoiceRequired) return error.units
    throw error
  }
  throw new CommercialAccessError(403)
}

// Read the request body outside the transaction. Never reuse an earlier grant for a write.
export async function withWorkspaceSession<T>(token: string | undefined, action: (subject: Subject) => Promise<T>, expectedId?: string) {
  return resolveWorkspace(token,action,expectedId)
}

async function resolveWorkspace<T>(token:string|undefined,action:(subject:Subject)=>Promise<T>,expectedId?:string,selection?:string|null) {
  const lab = localClinicalLab()
  if (process.env.PAP_R03_LAB && !lab) throw new CommercialAccessError(403)
  if (!token) throw new CommercialAccessError(401)
  try {
    return await db.$transaction(async tx=>{
      const session = await validateSession(token,{client:tx,updateLastSeen:false})
      await lockCourseActorRows(tx,session.user.id,session.session.id)
      const execute = (subject: Subject) => {
        if (expectedId !== undefined && expectedId !== subject.userId) throw new CommercialAccessError(403)
        return workspaceCommit.run(async()=>{
          const current=await validateSession(token,{client:tx,updateLastSeen:false})
          if(current.session.id!==session.session.id || current.user.id!==session.user.id) throw new CommercialAccessError(403)
        },()=>action(subject))
      }
      if (!lab) return execute(await authorizeCommercialActor(tx,session))
      const profile = await getEffectiveAccessProfile(session.user.id,tx)
      if (!profile || profile.roles.some(r=>r.key==='PAP_ADMIN'||r.key==='PAP_MANAGER')) throw new CommercialAccessError(403)
      const professionals = profile.roles.filter(r=>r.key==='PROFESSIONAL' && r.scope==='HEALTH_UNIT' && r.organization)
      if (!professionals.length) {
        if (selection!==undefined) throw new CommercialAccessError(403)
        return execute(await authorizeCommercialActor(tx,session))
      }
      if (profile.roles.some(r=>r.key==='COMMERCIAL')) throw new CommercialAccessError(403)
      try { await requireOperationalMfa(session,tx) } catch(error) {
        if (error instanceof OperationalMfaRequiredError) throw new CommercialMfaRequiredError()
        throw error
      }
      const actorUserId=session.user.id, sessionId=session.session.id
      const scope={actorUserId, sessionId, action:'CLINICAL_UNIT_SELECTED',resourceType:'HEALTH_UNIT'}
      // Never fall through to another unit when a selected membership is revoked.
      const previous=await tx.auditEvent.findFirst({
        where:{...scope,outcome:'SUCCESS'},orderBy:[{occurredAt:'desc'},{id:'desc'}],
        select:{organizationId:true,occurredAt:true},
      })
      const target=selection===null ? null : selection ?? previous?.organizationId ??
        (professionals.length===1 ? professionals[0].organization!.id : null)
      const units:Unit[]=[]
      for (const role of professionals) {
        const unit=role.organization!
        if (target && target!==unit.id) continue
        if (!['patient.read','encounter.create','vital_signs.read','meows.evaluate'].every(p=>role.permissions.includes(p))) continue
        try {
          await lockCourseScope(tx,unit.id)
          await requireRegistrationAccess(tx,actorUserId,unit.id)
          units.push({id:unit.id,name:unit.name})
        } catch (error) {
          if (!(error instanceof AccessDeniedError)) throw error
        }
      }
      if (!target && units.length) throw new UnitChoiceRequired(units)
      if (units.length!==1) {
        if (selection===undefined && previous) throw new UnitChoiceRequired([])
        throw new CommercialAccessError(403)
      }
      const unit=units[0]
      if (selection) {
        // Serialize switches against readers holding a shared lock on this session.
        const occurredAt=new Date(Math.max(Date.now(),(previous?.occurredAt.getTime()??0)+1))
        await tx.session.update({where:{id:sessionId},data:{lastSeenAt:new Date()}})
        await tx.auditEvent.create({data:{...scope,organizationId:unit.id,resourceId:unit.id,occurredAt}})
      }
      return execute({userId:'clinical:'+unit.id+':'+actorUserId,displayName:session.user.displayName,
        unit,multipleUnits:professionals.length>1})
    },{isolationLevel:'RepeatableRead',timeout:15000})
  } catch (error) {
    if (error instanceof InvalidSessionError || error instanceof ExpiredSessionError ||
        error instanceof RevokedSessionError || error instanceof InactiveSessionUserError) throw new CommercialAccessError(401)
    throw error
  }
}
