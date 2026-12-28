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

type Subject = {userId: string; displayName: string}

// Read the request body outside the transaction. Never reuse an earlier grant for a write.
export async function withWorkspaceSession<T>(token: string | undefined, action: (subject: Subject) => Promise<T>, expectedId?: string) {
  const lab = localClinicalLab()
  if (process.env.PAP_R03_LAB && !lab) throw new CommercialAccessError(403)
  if (!token) throw new CommercialAccessError(401)
  try {
    return await db.$transaction(async tx=>{
      const session = await validateSession(token,{client:tx,updateLastSeen:false})
      await lockCourseActorRows(tx,session.user.id,session.session.id)
      const execute = (subject: Subject) => {
        if (expectedId !== undefined && expectedId !== subject.userId) throw new CommercialAccessError(403)
        return action(subject)
      }
      if (!lab) return execute(await authorizeCommercialActor(tx,session))
      const profile = await getEffectiveAccessProfile(session.user.id,tx)
      if (!profile || profile.roles.some(r=>r.key==='PAP_ADMIN'||r.key==='PAP_MANAGER')) throw new CommercialAccessError(403)
      const professionals = profile.roles.filter(r=>r.key==='PROFESSIONAL' && r.scope==='HEALTH_UNIT' && r.organization)
      if (!professionals.length) return execute(await authorizeCommercialActor(tx,session))
      const role = professionals[0]
      if (professionals.length!==1 || profile.roles.some(r=>r.key==='COMMERCIAL') ||
        !['patient.read','encounter.create','vital_signs.read','meows.evaluate'].every(p=>role.permissions.includes(p))) {
        throw new CommercialAccessError(403)
      }
      try { await requireOperationalMfa(session,tx) } catch(error) {
        if (error instanceof OperationalMfaRequiredError) throw new CommercialMfaRequiredError()
        throw error
      }
      try {
        await lockCourseScope(tx,role.organization!.id)
        await requireRegistrationAccess(tx, session.user.id, role.organization!.id)
      } catch (error) {
        if (error instanceof AccessDeniedError) throw new CommercialAccessError(403)
        throw error
      }
      return execute({userId:'clinical:'+role.organization!.id+':'+session.user.id,displayName:session.user.displayName})
    },{isolationLevel:'RepeatableRead',timeout:15000})
  } catch (error) {
    if (error instanceof InvalidSessionError || error instanceof ExpiredSessionError ||
        error instanceof RevokedSessionError || error instanceof InactiveSessionUserError) throw new CommercialAccessError(401)
    throw error
  }
}
