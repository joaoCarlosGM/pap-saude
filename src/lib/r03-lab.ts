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
export function r03CourseLab(env=process.env){
  return localClinicalLab(env) && new URL(env.DATABASE_URL!).port==='16436'
}
