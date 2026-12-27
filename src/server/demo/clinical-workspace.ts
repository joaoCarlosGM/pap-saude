import { validateSession } from '../auth/session.service'
import { requireOperationalMfa, OperationalMfaRequiredError } from '../auth/operational-mfa.service'
import { getEffectiveAccessProfile } from '../iam/effective-access-profile.service'
import { db } from '../db/client'
import { CommercialAccessError, CommercialMfaRequiredError, requireCommercialSession } from './commercial-access.service'

export function localClinicalLab(env = process.env) {
  if (env.PAP_R03_LAB !== '1' || env.PAP_ADMIN_BETA_ONLY === '1' ||
    env.PAP_EMAIL_EXTERNAL_ENABLED !== '0' || env.PAP_H47_DATABASE_URL_FILE) return false
  try {
    const iam = new URL(env.DATABASE_URL!)
    const commercial = new URL(env.PAP_H47_DATABASE_URL!)
    const clinical = new URL(env.PAP_R03_CLINICAL_URL!)
    return [iam, commercial, clinical].every(u=>u.protocol==='postgresql:' && u.hostname==='127.0.0.1' && u.password) &&
      ['127.0.0.1:16436/pap_r03_close','127.0.0.1:15436/pap_p0_unified_rc','127.0.0.1:25443/pap_r02_lab'].includes(iam.host+iam.pathname) &&
      ((iam.port==='16436' && commercial.port==='16437' && clinical.port==='16438') ||
       (iam.port==='15436' && commercial.port==='15437' && clinical.port==='15438') ||
       (iam.port==='25443' && commercial.port==='25443' && clinical.port==='25444')) &&
      iam.password !== commercial.password && iam.password !== clinical.password &&
      clinical.password !== commercial.password &&
      [clinical,commercial].every(u=>u.username==='pap_h47_runtime' && u.pathname==='/pap_h47_showcase' && !u.search && !u.hash)
  } catch { return false }
}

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
    return {userId:'clinical:'+role.organization!.id+':'+session.user.id,displayName:session.user.displayName}
  },{isolationLevel:'RepeatableRead'})
  return subject ?? requireCommercialSession(token)
}
