import {createHash} from 'node:crypto'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const root='src/features/vitrine-premium/'
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(dir+e.name+'/'):[dir+e.name])}
const navigationPath='src/server/auth/login-navigation.service.ts';
// Closed, byte-exact exception: only the approved post-MFA destination changes.
// All challenge/session/onboarding checks and all other auth files stay frozen.
function assertNavigationContract(current,baseline){
 const edits=[
  ['destination: "/admin" | "/dashboard" | "/primeiros-passos" | "/comercial" | "/aguardando-autorizacao";',
   'destination: "/admin" | "/admin/manager" | "/dashboard" | "/cursos" | "/primeiros-passos" | "/comercial" | "/aguardando-autorizacao";'],
  ['  // Effective permissions already intersect the canonical role catalogue,',
   '  const destination = accessDestination(profile);\n  // Effective permissions already intersect the canonical role catalogue,'],
  ['      !profile.permissions.includes(PERMISSIONS.PATIENT_READ))',
   '      !profile.permissions.includes(PERMISSIONS.PATIENT_READ) &&\n      destination !== "/cursos")'],
  ['  return {\n    view: "REDIRECT",\n    destination: profile.canAccessAdmin ? "/admin" : "/dashboard",\n  };',
   '  if (destination === "/login") return { view: "RESTRICTED" };\n  return {\n    view: "REDIRECT",\n    destination,\n  };'],
 ];
 let expected=baseline;
 for(const [before,after]of edits){assert.equal(expected.split(before).length,2,'unique approved navigation edit');expected=expected.replace(before,after);}
 assert.equal(current,expected,'only approved destination selection may differ from frozen auth');
}
test('accessibility styles stay inside synthetic surfaces and cannot import external assets',()=>{
 const css=readFileSync(root+'accessibility.css','utf8').replace(/\/\*[\s\S]*?\*\//g,'')
 assert.doesNotMatch(css,/@import|\burl\s*\(/i)
 for(const [,header]of css.matchAll(/([^{}]+)\{/g)){
  const selector=header.trim();if(selector.startsWith('@media'))continue
  let depth=0,branch='';const branches=[]
  for(const char of selector){if(char==='('||char==='[')depth++;if(char===')'||char===']')depth--;if(char===','&&depth===0){branches.push(branch.trim());branch=''}else branch+=char}
  branches.push(branch.trim())
  for(const item of branches)assert.match(item,/^(?:\.dark )?(?::is\(\[data-vitrine-premium\],\[data-vitrine-dialog\]\)|\[data-vitrine-premium\])(?:\s|\[|$)/,'unscoped synthetic style')
 }
})
test('Premium runtime dependency graph never imports operational code, database or clinical APIs',()=>{
 for(const path of files(root)){
  const text=readFileSync(path,'utf8');
  // H47 has a finite same-origin adapter; the historical operational boundary still applies.
  const inspected = path === root+'components/demo/DemoProvider.tsx'
   ? text.replaceAll(/\bfetch\(showcaseStatePath, \{/g, '{')
   : path === root+'lib/demo/persistence.ts' ? text.replace("'/api/showcase-state'", "''") : text;
  assert.ok(!/\bfetch\s*\(|\/api\/|@\/server\/|@\/lib\/clinical|prisma|postgresql:\/\//i.test(inspected),path)
  if(path === root+'lib/demo/persistence.ts') assert.ok(text.includes("showcaseStatePath = '/api/showcase-state'"));
  for(const match of text.matchAll(/(?:from\s*|import\s*)['"](@\/[^'"]+)/g))assert.ok(match[1].startsWith('@/features/vitrine-premium/')||['@/lib/consciousness','@/components/premium/HelpCard','@/components/premium/RouteHero','@/components/premium/premium.css','@/components/courses/CourseCatalog','@/components/courses/LessonBlockRenderer','@/lib/courses/schema','@/lib/courses/types'].includes(match[1]),`${path}: ${match[1]}`)
 }
})
test('no root operational route literal in synthetic components; only explicit Commercial return escapes namespace',()=>{
 for(const path of files(root)){
  const text=readFileSync(path,'utf8');assert.ok(!/["'`]\/(dashboard|pacientes|registro|atendimentos|chat|protocolos|cursos|ferramentas|configuracoes)(?:[\/"'`?])/.test(text),path)
 }
 assert.ok(readFileSync(root+'components/layout/Sidebar.tsx','utf8').includes('href="/comercial"'))
 assert.ok(readFileSync(root+'components/layout/DashboardShell.tsx','utf8').includes("next.pathname.startsWith('/vitrine/')"))
})
// Exact R03 changes. New handlers are pinned as well as historical routes.
const stabilityPins = Object.freeze({
 'src/server/registration-scope.ts':'e2c461b2f4901537a4cd9b3d4394daced2475c5b0ae77f9520527f20d59ac308',
 'src/features/vitrine-premium/lib/demo/persistence.ts':'537fa3700560192eae3bce1385c0e9238243ace4b45ac03e9c3235a16fee7830',
 'src/features/vitrine-premium/components/configuracoes/ProfileSettings.tsx':'a7b5715a31cfcea8766c2a08ad8d6c0546bc9ecec1bdea6a57e48884a7e65b36',
 'src/server/demo/workspace-longitudinal.ts':'778e00a2f4077612f10448c6394f61ea18ea6d05201f1c5868b4ec364d2d4c8b',
 'scripts/stability/004-longitudinal.sql':'d53043eb3223b550d7cd6e9429bf37b234a384c7a5ad98e96fc47352a36cdcc3',
 'src/server/vital-signs/vital-signs.service.ts':'3032f1d4f1866ce2149b5d299a440a354d6267baea3746cdd0c7204093412e7f',
 'src/server/obstetric-data/obstetric-data.types.ts':'02e5243954d3f22dec8427f61de8c111828bed33d8d13e84c04f9f307f699745',
 'src/server/obstetric-data/obstetric-data.service.ts':'f4138cf7abce555a0e8affce013a39619b4aa1fd8e4b9794a12fa14d5a5276dd',
 'src/server/encounters/encounter.service.ts':'4dcf5129ea29cdad3e842348eb953578ffef311fb3086fcd1e8382f847d2f34d',
 'src/server/demo/showcase-documents.ts':'c9c7c5147ded0115302186b5c9cd934c5d2b3d375dbf989fa62de3e53c0b8f93',
 'src/components/registro/steps/ObstetricStep.tsx':'6be95e0408773adda4abd98a55db8d082571067268a80512528652f2cf37a1be',
 'prisma/schema.prisma':'663e1d7523d62f8f60249b6210bd0f7ed010616bea716d24f8126e41d88eb6fa',
 'deploy/admin-beta/migration-manifest.json':'aba3d1db8c5c4e30835d90cf507f1027a381265627f9182098740014255dd606',
 'src/server/registration-repository.ts':'892fd94b3f20d80e9b2cd2f09fce55d450b3bdc916cffae64f881a6b01f99719',
 'src/server/demo/workspace-records.ts':'f5dcab2c93f615d6b49f13083f4a664342f0e91a134fc16999b3661f0e92925c',
 'src/server/demo/workspace-commit.ts':'6e4de8e69a21c40462810492fc63e4f8b7af6b67f1a29f95b610acc815b3b39f',
 'src/lib/obstetric-observation.ts':'e5a528a4e10592b17fadd288dec47c232e4e496e9babbf609ec824c4d2bd9da8',
 'scripts/stability/003-clinical.sql':'5dbd7b55ab92e4343f53a397da6e8032a9b495d57ea6464564ab23ead3c8cb79',
 'prisma/migrations/20261228010000_r03_observations/migration.sql':'2d5433d0e8f1989c9f40a387451d97491b4f5374d9d4714fac01e31f08555bb1',
 'src/app/selecionar-ubs/UnitPicker.tsx':'0a77f80915568e9a0294b322121276ff99062fe8010f1bd609a73b16bdc1201a',
 'src/features/vitrine-premium/components/demo/DemoProvider.tsx':'077ab7672a66cc149c9743818f98745e143af7533c97f2dd1a5ddb54a1e00317',
 'src/app/(showcase)/vitrine/pacientes/[id]/page.tsx':'0570ca7f9307f5f51cdcd2e5939cc1a7846228b473ab878d639946c39c97d708',
 'src/app/(showcase)/vitrine/layout.tsx':'f04bd6a9e5afc124135863eab47e1c744f2d257f10f638db72418522a21db050',
 'src/app/selecionar-ubs/page.tsx':'ea9b9b0b9cafadb4b34c2ce5f5019edd722ccc0713600f7056412b3a76aa6139',
 'src/lib/clinical-api/registration-preflight.ts':'df36dc3e32f0bbfe018432274d1c8a2214830d4b1bb376c8b5e5d4ba42f26ca4',
 'src/features/vitrine-premium/components/registro/steps/VitalSignsStep.tsx':'89c0d679c764828c2fd06c1ac46ea41155f2d4366070655fec3fce6089932a99',
 'src/features/vitrine-premium/components/registro/steps/ResultStep.tsx':'e4ea3db3aa7cffd97f6f3816f2a780be8b20d69fb69b12c1681f1cd6d443a285',
 'src/features/vitrine-premium/components/registro/RegistrationWizard.tsx':'1c220cc30e917c753c6e96c72ed1093113668b5ce4384ee50da484e28e0b0d64',
 'src/features/vitrine-premium/components/atendimentos/AtendimentoDetailsModal.tsx':'ccf3d905a34257d5dd9ed83645ed91c5ac7331e83fc01c40cafaf79dd97da15d',
 'src/components/registro/steps/VitalSignsStep.tsx':'35e1062c58e7a37d856314f01620382f13c59feef652a174506a4a6d61002d20',
 'src/lib/consciousness.ts':'09dfd06e14560a427f4a542cb3644f15590322289785793a40dc43fabd8ff959',
 'src/server/demo/commercial-access.service.ts':'567480397dcbbdb7bf7d0b1bc02d1379590a146b41933764889b9be59880f9ee',
 'src/server/courses/context.ts':'1c9e9efc043ec90ed328ac21a5b5e1bbefa1dfc57bf590ad10c3d663472f8578',
 'src/server/clinical-registration/registration.validation.ts':'84f8c7a560054991e395cb9caf51ba2134ff09933281fd05c50c45e3f6b7e845',
 'src/server/clinical-registration/registration.service.ts':'d00b75ca89faeb40fe66208bda683306d5506daa3450fa7163558fea341749b2',
 'src/features/vitrine-premium/types/atendimento.ts':'0c1e80bb670a4beb58ce2d2503fbb9615ffc0a3675a141b73ddc085e34707221',
 'src/server/iam/unit-scope.ts':'ab03614fd6cbdd0af88e45c4cfcf3653066a2867df157c7ab629aedeffb4bbd2',
 'src/server/iam/registration-access.ts':'1c0e59493b40a3a10513caea00eaaa7f15bf9e6b7a8b68a87c2afdffde716dcc',
 'src/lib/r03-lab.ts':'5d158dc82944149519d92fd41c1e532e30f9e11b09b729b09593069d011163de',
 'src/server/iam/system-role-catalog.ts':'12b0ccdfa9ea4561a86280a14020d23957b06d1004bc841b36879e11c5057d80',

 'deploy/admin-beta/Dockerfile.tools':'3aa3f3d90beff7744062d20a06f8056b150607d71464c112a79b4c3ae73cae66',
 'src/server/email/templates.ts':'af317f0303934d7663c9c10e3893c9550a522c8487d7ddf403f8350fcaf36df2',

 'src/app/api/showcase-state/cartao/[id]/route.ts':'3943e07f590e734239bf11c91b5c662ed79042d0d2316230fdc8ac8421e15ed3',
 'src/app/api/showcase-state/documento/[id]/route.ts':'2fdfad4202b6ed5994c98bcf06e4b0ae9603099bf7918f908d07fb4e4a31af03',
 'src/app/api/showcase-state/route.ts':'908dbdb58a00a162e3659f1116168bafd425d6049c3a84a4981f7ceee1d3da0d',
 'src/features/vitrine-premium/lib/demo/assessment-presentation.ts':'3ca96db0bf85a70b435832016967a4f5d46d6e137087da0fd751b9e4fd91edd9',
 'src/features/vitrine-premium/lib/demo/data.ts':'a7bd7c1cfc6bce3c0d46a63931e95190430424a4ae2b99aa08990f5824e1688b',
 'src/features/vitrine-premium/lib/demo/meows.ts':'b92450284081533dc14f21cc9d043894db5424f68c2ef7059f62680eecb7e40a',
 'src/features/vitrine-premium/lib/demo/motion.ts':'2d4a7db13c31bda1482ea240d44d1bc2bc968c23f3a52e8581ce7f8487b226bd',
 'src/features/vitrine-premium/types/meows.ts':'0593fedfe1852513d09868e69b921cc37a7932e9913174915d66d467fbca1c0b',
 'src/proxy.ts':'daef83edd49c65194b13b65d8006f74279b60d309499b7a9ba8c8b617555c7cc',
 'src/server/demo/clinical-assessment.ts':'92ca219b802ad6a84febdfa7242d29e85484ea31ed64150a70b627bc0dd98c91',
 'src/server/demo/clinical-workspace.ts':'39ce9c53fe4335efe3b596890f0ab9f41bdebd629a325b160cde9b23dba59a04',
 'src/server/demo/commercial-page-session.ts':'295317b220196ba1b49525a113130fe57e94db643c8d3a49f3e5aadc7d7850cd',
 'src/server/demo/showcase-state.ts':'9832f349feb679849897d26e07490566a1f0c1fec48ae387f3bd37bd35c31e6a',
})
function verifyStabilityBytes(path,bytes){
 assert.equal(createHash('sha256').update(bytes).digest('hex'),stabilityPins[path],path)
}
test('R03 freezes each workspace change and rejects a byte mutation',()=>{
 for(const path of Object.keys(stabilityPins)){
  const bytes=readFileSync(path)
  verifyStabilityBytes(path,bytes)
  assert.throws(()=>verifyStabilityBytes(path,Buffer.concat([bytes,Buffer.of(32)])))
 }
 assert.equal(existsSync('src/lib/meows.ts'),false,'never restore zero-score stub')
})
test('Beta1 preserves authentication, clinical contracts, KPIs and all historical migrations; LMS additions are isolated',()=>{
 const base='c7b1d755';
 const before=path=>execFileSync('git',['show',`${base}:${path}`],{encoding:'utf8'});
 const unchanged=['src/server/auth','src/server/clinical','src/server/clinical-registration','src/server/clinical-dashboard','src/server/vital-signs','src/server/obstetric-data','src/server/clinical-revision','src/server/encounters','src/server/patients','src/server/pregnancies','src/server/meows','src/lib/clinical-api','src/app/globals.css','package-lock.json','tsconfig.json','Dockerfile','src/server/iam/authorization.service.ts','src/server/iam/effective-access-profile.service.ts','src/server/iam/bootstrap.service.ts','src/server/iam/role-assignment.service.ts','src/components/premium/ClinicalDashboardView.tsx'];
 for(const path of unchanged){
  if(['src/server/clinical-registration','src/server/vital-signs','src/server/obstetric-data','src/server/encounters'].includes(path)){
   const inventory=execFileSync('git',['ls-tree','-r','--name-only',base,'--',path],{encoding:'utf8'}).trim().split('\n')
   assert.deepEqual(files(path+'/').sort(),inventory.sort())
   for(const file of inventory){
    if(Object.hasOwn(stabilityPins,file)){
     verifyStabilityBytes(file,readFileSync(file))
     assert.equal(before(file),execFileSync('git',['show','cd1f861:'+file],{encoding:'utf8'}))
    }else assert.equal(readFileSync(file,'utf8'),before(file),file)
   }
  }else if(path==='src/lib/clinical-api'){
   const preflight=path+'/registration-preflight.ts'
   verifyStabilityBytes(preflight,readFileSync(preflight))
   assert.equal(execFileSync('git',['show','f724539:'+preflight],{encoding:'utf8'}),before(preflight).replace('data.nivelConsciencia || "ALERT"','data.nivelConsciencia'))
   assert.equal(execFileSync('git',['diff',base,'--',path,':(exclude,literal)'+preflight],{encoding:'utf8'}),'')
  }else if(path==='src/server/auth'){
   const historicalAuth=execFileSync('git',['ls-tree','-r','--name-only',base,'--',path],{encoding:'utf8'}).trim().split('\n');
   assert.deepEqual(files(path+'/').sort(),historicalAuth.sort(),'auth file inventory remains frozen');
   assert.equal(execFileSync('git',['diff',base,'--',path,`:(exclude)${navigationPath}`],{encoding:'utf8'}),'','all other authentication files');
   assertNavigationContract(readFileSync(navigationPath,'utf8'),before(navigationPath));
  }else if(path==='Dockerfile'){
   const patch='# CVE-2026-124747. Resolve signed Alpine updates only during image construction.\nRUN apk add --no-cache --upgrade busybox busybox-binsh ssl_client\n';
   assert.equal(readFileSync(path,'utf8'),before(path).replace(' AS base\n',' AS base\n'+patch));
  }else if(path==='package-lock.json'){
   const h45=execFileSync('git',['show','1129ad72f48000bf4510e043834589386f730358:package-lock.json'],{encoding:'utf8'});
   assertPdfDependencyOnly(JSON.parse(h45),JSON.parse(before(path)));
   assertH46DependencyIntegrity();
  }
  else assert.equal(execFileSync('git',['diff',base,'--',path],{encoding:'utf8'}),'',path);
 }
 const historical=execFileSync('git',['ls-tree','-r','--name-only',base,'--','prisma/migrations'],{encoding:'utf8'}).trim().split('\n');assert.equal(historical.filter(p=>p.endsWith('/migration.sql')).length,35);
 for(const path of historical)if(Object.hasOwn(stabilityPins,path))verifyStabilityBytes(path,readFileSync(path));else assert.equal(readFileSync(path,'utf8'),before(path),path);
 for(const path of execFileSync('git',['ls-tree','-r','--name-only',base,'--','src/app/api'],{encoding:'utf8'}).trim().split('\n'))if(Object.hasOwn(stabilityPins,path))verifyStabilityBytes(path,readFileSync(path));else assert.equal(readFileSync(path,'utf8'),before(path),path);
 const old=before('prisma/schema.prisma'),current=readFileSync('prisma/schema.prisma','utf8');
 const blocks=text=>new Map([...text.matchAll(/^(model|enum) (\w+) \{[\s\S]*?^\}/gm)].map(m=>[m[2],m[0]]));
 const baseline=blocks(old),updated=blocks(current),normalize=text=>text.replace(/^.*\b(?:Course|CourseVersion|CourseAsset|CoursePublication|CourseAudience|CourseAssignment|CourseEnrollment)\??(?:\[\])?.*$/gm,'').replace(/(invitationId String)\?/, '$1').replace(/(invitation AccessInvitation)\?/, '$1').replace(/^.*course(?:Enrollment|Publication)Id String\?.*$/gm,'').replace(/\s+/g,' ').trim();
 verifyStabilityBytes('prisma/schema.prisma',Buffer.from(current))
 const prior=blocks(execFileSync('git',['show','f724539:prisma/schema.prisma'],{encoding:'utf8'}))
 for(const [name,block]of baseline)assert.equal(normalize((name==='ObstetricData'?prior:updated).get(name)||''),normalize(block),`existing schema ${name}`);
 const newModels=[...updated.keys()].filter(n=>!baseline.has(n));assert.deepEqual(newModels.sort(),['Course','CourseVersion','CourseModule','CourseLesson','CourseAsset','CourseAssessment','CourseQuestion','CoursePublication','CourseAudience','CourseAssignment','CourseEnrollment','CourseProgress','CourseAttempt'].sort());
 const sql=readFileSync('prisma/migrations/20261030090000_beta1_courses_lms/migration.sql','utf8');
 for(const [,table]of sql.matchAll(/ALTER TABLE "?([a-z_]+)"?/g))assert.ok(table.startsWith('course_')||table==='courses'||table==='user_notifications',table);
 assert.doesNotMatch(sql,/\b(?:UPDATE|DELETE FROM|INSERT INTO|TRUNCATE)\s+"?(?:users|sessions|mfa_factors|mfa_recovery_codes|patients|encounters|role_assignments)\b/i);
 const clean=text=>text.replace(/^.*(?:PERMISSIONS\.COURSE_|COURSE_\w+:|ORGANIZATION_MUNICIPALITY_CREATE|\/\/ Narrow delegated inclusion|\/\/ LMS:).*$/gm,'').replace(/\s+/g,' ').trim();
 for(const path of ['src/server/iam/permissions.ts','src/server/iam/system-role-catalog.ts']){
   let actual=readFileSync(path,'utf8')
   if(path.endsWith('system-role-catalog.ts')){
    verifyStabilityBytes(path,Buffer.from(actual))
    actual=actual.replace('import {r03CourseLab} from "../../lib/r03-lab"\n','')
      .replace("): SystemRoleDefinition | (Omit<SystemRoleDefinition,\"key\"> & {key:\"R03_LAB_LEARNER\"}) | undefined {\n  if (key === \"R03_LAB_LEARNER\" && r03CourseLab()) {\n    return {\n      key, name:\"Aluno sint\u00e9tico\", description:\"Somente matr\u00edcula pr\u00f3pria no laborat\u00f3rio local R03\",\n      scope:\"HEALTH_UNIT\",\n      permissions:[PERMISSIONS.COURSE_PROGRESS_OWN_READ, PERMISSIONS.COURSE_PROGRESS_OWN_WRITE],\n    }\n  }\n",'): SystemRoleDefinition | undefined {\n')
   }
   assert.equal(clean(actual),clean(before(path)),`existing IAM catalog ${path}`)
 }
 const invitation='src/server/access-invitations/access-invitation.service.ts';assert.equal(readFileSync(invitation,'utf8').replace('!notice.invitation || ',''),before(invitation));
 const allowed=new Set([...Object.keys(stabilityPins).filter(p=>p.startsWith('src/server/')),'src/server/email/templates.ts','src/server/iam/permissions.ts','src/server/iam/system-role-catalog.ts','src/server/notifications/notification.service.ts',invitation,'src/server/account/workspace-identity.service.ts','src/server/admin-beta/delegated-institutions.service.ts',navigationPath,
   'src/server/demo/showcase-state.ts','src/server/demo/showcase-card-model.ts','src/server/demo/showcase-cards.ts',
   'src/server/demo/showcase-chart.ts','src/server/demo/showcase-documents.ts',
 ]);
 const changed=execFileSync('git',['diff','--name-only',base,'--','src/server'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
 for(const path of changed)assert.ok(path.startsWith('src/server/courses/')||allowed.has(path),path);
 const syntheticCore=execFileSync('git',['ls-tree','-r','--name-only',base,'--',root+'lib/demo',root+'types'],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
 const registrationChanges=new Set([root+'lib/demo/data.ts',root+'types/registration.ts',root+'types/paciente.ts']);
 for(const path of syntheticCore.filter(path=>!registrationChanges.has(path)))if(Object.hasOwn(stabilityPins,path))verifyStabilityBytes(path,readFileSync(path));else assert.equal(readFileSync(path,'utf8'),before(path),`synthetic core ${path}`);
 // New shared components remain pure. A shared renderer never acquires an API/data provider.
 for(const path of ['src/components/courses/CourseCatalog.tsx','src/components/courses/LessonBlockRenderer.tsx','src/lib/courses/types.ts','src/lib/courses/schema.ts'])assert.doesNotMatch(readFileSync(path,'utf8'),/\bfetch\s*\(|\/api\/|@\/server\/|@prisma|postgresql:\/\//i,path);
})
test('destination exception rejects challenge, MFA, session, onboarding, scope and write bypasses',()=>{
 const baseline=execFileSync('git',['show',`c7b1d755:${navigationPath}`],{encoding:'utf8'}),current=readFileSync(navigationPath,'utf8');
 assertNavigationContract(current,baseline);
 for(const [before,after]of [
  ['if (challengeToken)', 'if (false && challengeToken)'],
  ['await loadMfaChallenge(challengeToken)', 'Promise.resolve()'],
  ['await validateSession(sessionToken, { updateLastSeen: false })', 'await validateSession(sessionToken, { updateLastSeen: true })'],
  ['if (!state.verified)', 'if (false && !state.verified)'],
  ['state.progress?.status !== "COMPLETED"', 'false'],
  ['!profile.canAccessAdmin &&', 'false &&'],
  ['destination !== "/cursos"', 'destination !== "/dashboard"'],
  ['if (destination === "/login") return { view: "RESTRICTED" };',''],
 ]){
  assert.ok(current.includes(before),'security mutation targets an existing guard');
  assert.throws(()=>assertNavigationContract(current.replace(before,after),baseline));
 }
 assert.throws(()=>assertNavigationContract(current+'\nconsole.log(sessionToken);\n',baseline));
})
test('all showcase server leaves retain explicit commercial guard before mounting Premium and query rejection',()=>{
 for(const path of ['src/app/(showcase)/vitrine/layout.tsx','src/app/(showcase)/vitrine/page.tsx','src/app/(showcase)/vitrine/[section]/page.tsx','src/app/(showcase)/vitrine/pacientes/[id]/page.tsx','src/app/(showcase)/vitrine/aprender/[id]/page.tsx']){
  const text=readFileSync(path,'utf8');assert.ok(text.includes('await requireCommercialPageSession({workspace:true})'),path);if(!path.endsWith('/layout.tsx'))assert.ok(text.includes('notFound()'),path)
 }
 assert.ok(readFileSync(root+'components/pacientes/DemoPatientView.tsx','utf8').includes('notFound()'))
 assert.ok(readFileSync(root+'lib/demo/welcome-session.ts','utf8').includes('pap.vitrine.premium.welcome.v2'))
})

// Closed append-only exception for the local PDF renderer; no existing dependency may change.
function assertPdfDependencyOnly(current,baseline){
 const additions=['node_modules/pdfjs-dist','node_modules/@napi-rs/canvas',...['android-arm64','darwin-arm64','darwin-x64','linux-arm-gnueabihf','linux-arm64-gnu','linux-arm64-musl','linux-riscv64-gnu','linux-x64-gnu','linux-x64-musl','win32-arm64-msvc','win32-x64-msvc'].map(p=>'node_modules/@napi-rs/canvas-'+p)];
 assert.deepEqual(Object.keys(current.packages).filter(p=>!Object.hasOwn(baseline.packages,p)).sort(),additions.sort());
 const expectedRoot=structuredClone(baseline.packages['']);expectedRoot.devDependencies['pdfjs-dist']='6.5.438';assert.deepEqual(current.packages[''],expectedRoot);
 for(const [name,value]of Object.entries(baseline.packages))if(name)assert.deepEqual(current.packages[name],value,`frozen dependency ${name}`);
 for(const name of additions){const item=current.packages[name];assert.equal(item.version,name.endsWith('pdfjs-dist')?'6.5.438':'1.1.1');assert.equal(item.dev,true);assert.match(item.resolved,/^https:\/\/registry\.npmjs\.org\//);assert.match(item.integrity,/^sha512-/);if(!name.endsWith('pdfjs-dist'))assert.equal(item.optional,true);}
 const strip=p=>Object.fromEntries(Object.entries(p).filter(([key])=>key!=='packages'));assert.deepEqual(strip(current),strip(baseline));
}


// H46: closed security-patch exception.
// Historical H45 PDF dependency contract remains independently verified.
const H46_DEPENDENCY_HASHES = Object.freeze({
 'package.json':
  '608b2df2cc89ae699c35393d84273ccb90926fc8f68d8abc3624eb3fe4c852b2',
 'package-lock.json':
  '70a53d4309c74713c80463a164755bed0e6b6d8edbc4164dfb9f221b5abd42ba',
 'docker/migrator/package.json':
  '5bd5b79144fdc5b24dd58100796cd7a16b8c2ddaf0fc748df6e031268cd8ff0c',
 'docker/migrator/package-lock.json':
  '044681a3274952238e40938a075fae0fb601837e82c841693403692671376b07'
});

// R03.5 security upgrade. Verify both the historical base and current bytes.
const reviewedDependencies=Object.freeze({
 'package.json':'ad126cd2c7b6c27521a80d7a554e27b9db6cf9b45483a78b261c0595004d08f8',
 'package-lock.json':'71f33688c01e5680c4d2e201323ae1a1c8ac5940a5b58e06829a829de4c87b69',
 'docker/migrator/package.json':'953764c32fdd96d65c01e72cf0ced7d6f344b03a715887fac0f5d7786a61a0e8',
 'docker/migrator/package-lock.json':'4b5a0da805b54fb6d105bec3715bf4cb11312581410631602e3c0287c0711a60',
});
function assertH46DependencyIntegrity(reader=readFileSync){
 for(const [path,hash] of Object.entries(reviewedDependencies)){
  assert.equal(createHash('sha256').update(reader(path)).digest('hex'),hash,'Unauthorized dependency change: '+path);
 }

 for(const [path,expected] of Object.entries(H46_DEPENDENCY_HASHES)){
  const actual=createHash('sha256').update(execFileSync('git',['show','376947832e1eb33ae9b3bd65122895dc19b97ea3:'+path])).digest('hex');
  assert.equal(actual,expected,`Unauthorized dependency change: ${path}`);
 }
}

test('H46 security patch rejects unauthorized dependency mutations',()=>{
 assertH46DependencyIntegrity();

 for(const target of Object.keys(H46_DEPENDENCY_HASHES)){
  assert.throws(()=>{
   assertH46DependencyIntegrity(path=>{
    const content=readFileSync(path);
    return path===target
     ? Buffer.concat([content,Buffer.from(' ')])
     : content;
   });
  },/Unauthorized dependency change/);
 }
});

test('R03 hydration changes only the source of the dashboard civil day',()=>{
 const code=readFileSync(root+'lib/demo/data.ts','utf8')
 const previous=code.replace('dashboardFrom(state:DemoState, reference=unitCivilDay()){\n const patients=', 'dashboardFrom(state:DemoState){\n const reference=unitCivilDay(), patients=')
 assert.notEqual(previous,code)
 assert.equal(createHash('sha256').update(previous).digest('hex'),'3e9fa52583fa95e27eba479ad3bdd5827d0c9828918a556f9b152365ddf8d9d6')
})
