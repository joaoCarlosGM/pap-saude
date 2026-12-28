import {readFileSync} from 'node:fs'
import {authenticateLogin} from '../../src/server/auth/login.service'
import {generateRecoveryCodes} from '../../src/server/auth/recovery-code.service'
import {completeMfaLoginWithRecoveryCode} from '../../src/server/auth/mfa-login.service'
import {revokeSessionByToken} from '../../src/server/auth/session.service'
import {viewCompletion} from './course-browser'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {db} from '../../src/server/db/client'
import {r03CourseLab} from '../../src/lib/r03-lab'
import {assertLocalDatabase} from '../../scripts/local/provision'
import {createVerifiedSession} from '../helpers/verified-session'
import {draft} from '../beta1/lms-fixtures'
import {saveDraft,publishVersion} from '../../src/server/courses/authoring.service'
import {releaseCourse} from '../../src/server/courses/publication.service'
import {assignCourse} from '../../src/server/courses/assignment.service'
import {myCourses,issueLabCertificate,getEnrollment,saveProgress,submitAttempt} from '../../src/server/courses/progress.service'
import {authorize} from '../../src/server/iam/authorization.service'

async function run(){
 assert.ok(r03CourseLab())
 await assertLocalDatabase()
 const label=process.env.R03_DISPOSABLE
 assert.ok(label && /^[a-f0-9]{48}$/.test(label))
 const [marker]=await db.$queryRaw<{tag:string}[]>`SELECT current_setting('pap.disposable',true) as tag`
 assert.equal(marker.tag,label)
 const session=async(role:string)=>{
   const actor=await db.user.findUniqueOrThrow({where:{email:role+'@unified.synthetic.invalid'}})
   return {user:actor,...await createVerifiedSession({userId:actor.id})}
 }
 const manager=await session('pap_manager'),unit=await session('health_unit_admin')
 const pro=await session('professional'),commercial=await session('commercial')
 const grant=await db.roleAssignment.findFirstOrThrow({where:{userId:commercial.user.id,role:{key:'R03_LAB_LEARNER'}}})
 const organizationId=grant.organizationId!
 assert.equal((await authorize({userId:commercial.user.id,organizationId,permission:'patient.read'})).allowed,false)
 const v=await saveDraft(manager.token,draft()),p=await publishVersion(manager.token,v.id)
 await releaseCourse(manager.token,p.publicationId,{organizationIds:[organizationId]})
 await assignCourse(unit.token,{publicationId:p.publicationId,organizationId,all:true,obligation:'RECOMMENDED',deadlineAt:null})
 for(const [learner,peer] of [[pro,commercial],[commercial,pro]]){
   const [{id}]=await myCourses(learner.token)
   const view=await getEnrollment(learner.token,id)
   const [one,two]=view.modules[0].lessons
   await assert.rejects(getEnrollment(peer.token,id))
   const halfway=await saveProgress(learner.token,id,{lessonId:one.id,revision:view.revision,action:'COMPLETE',acknowledged:true,answers:{check:0}})
   assert.equal((await getEnrollment(learner.token,id)).lastLessonId,one.id)
   const {codes}=await generateRecoveryCodes(learner.user.id)
   const previous=learner.token
   assert.equal(await revokeSessionByToken(previous,'LOGOUT'),true)
   await assert.rejects(getEnrollment(previous,id))
   const credentials=JSON.parse(readFileSync('.local/pap-r03-close/seed-accounts.json','utf8'))
   const account=credentials.accounts.find((a:{email:string})=>a.email===learner.user.email)
   const login=await authenticateLogin({email:learner.user.email,password:account.password,origin:'r03-disposable'})
   assert.equal(login.status,'MFA_REQUIRED')
   learner.token=(await completeMfaLoginWithRecoveryCode({challengeToken:login.challengeToken,recoveryCode:codes[0]})).sessionToken
   assert.notEqual(learner.token,previous)
   const resumed=await getEnrollment(learner.token,id)
   assert.equal(resumed.lastLessonId,one.id)
   assert.equal(resumed.revision,halfway.revision)
   await saveProgress(learner.token,id,{lessonId:two.id,revision:halfway.revision,action:'COMPLETE',acknowledged:true,answers:{}})
   await assert.rejects(issueLabCertificate(learner.token,id))
   const result=await submitAttempt(learner.token,id,{requestKey:randomUUID(),answers:{[view.assessment!.questions[0].id]:0}})
   assert.equal(result.certificationAvailable,true)
   const certificate=await issueLabCertificate(learner.token,id)
   assert.equal(certificate.learner,learner.user.displayName)
   await assert.rejects(issueLabCertificate(peer.token,id))
   assert.equal(await db.auditEvent.count({where:{resourceId:id,actorUserId:learner.user.id,organizationId,action:'COURSE_LAB_CERTIFICATE_ACCESSED'}}),1)
   if(process.argv.includes("--browser")){
     await viewCompletion(learner.token,learner===pro?"professional":"commercial",id)
     assert.equal(await db.auditEvent.count({where:{resourceId:id,actorUserId:learner.user.id,organizationId,action:'COURSE_LAB_CERTIFICATE_ACCESSED'}}),2)
   }
 }
 await db.roleAssignment.delete({where:{id:grant.id}})
 await assert.rejects(myCourses(commercial.token))
 console.log('PASS R08/R25/R37 service paths, peer denial, separate enrollments, audit and grant revocation')
}
run().finally(()=>db.$disconnect())
