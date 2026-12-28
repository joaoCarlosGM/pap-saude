import { requireRegistrationAccess } from '../iam/registration-access'
import { AccessDeniedError } from '../iam/authorization.errors'
import { validateSession } from '../auth/session.service'
import { requireOperationalMfa, OperationalMfaRequiredError } from '../auth/operational-mfa.service'
import { getEffectiveAccessProfile } from '../iam/effective-access-profile.service'
import { db } from '../db/client'
import { CommercialAccessError, CommercialMfaRequiredError, requireCommercialSession } from './commercial-access.service'

import {localClinicalLab} from '../../lib/r03-lab'
export {localClinicalLab}

// A lab-only subject, never a commercial role assignment or a patient identifier.
// The caller cannot select the store, user or health unit through a header or URL.
export async function requireWorkspaceSession(token: string | undefined) {
  if (process.env.PAP_R03_LAB && !localClinicalLab()) throw new CommercialAccessError(403)
  if (!localClinicalLab()) return requireCommercialSession(token)
  if (!token) throw new CommercialAccessError(401)
  const subject = await db.$transaction(async tx=>{
    const session = await validateSession(token,{client:tx,updateLastSeen:false})
      .catch(()=>{throw new CommercialAccessError(401)})
    const profile = await getEffectiveAccessProfile(session.user.id,tx)
    if (!profile || profile.roles.some(r=>r.key==='PAP_ADMIN'||r.key==='PAP_MANAGER')) throw new CommercialAccessError(403)
    const professionals = profile.roles.filter(r=>r.key==='PROFESSIONAL' && r.scope==='HEALTH_UNIT' && r.organization)
    if (!professionals.length) return null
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
      await requireRegistrationAccess(tx, session.user.id, role.organization!.id)
    } catch (error) {
      if (error instanceof AccessDeniedError) throw new CommercialAccessError(403)
      throw error
    }
    return {userId:'clinical:'+role.organization!.id+':'+session.user.id,displayName:session.user.displayName}
  },{isolationLevel:'RepeatableRead'})
  return subject ?? requireCommercialSession(token)
}
