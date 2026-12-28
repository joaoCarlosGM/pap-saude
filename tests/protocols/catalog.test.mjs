import {createHash} from 'node:crypto';
const reviewed={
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
 'src/app/api/showcase-state/route.ts':'908dbdb58a00a162e3659f1116168bafd425d6049c3a84a4981f7ceee1d3da0d',
 'src/app/api/showcase-state/documento/[id]/route.ts':'2fdfad4202b6ed5994c98bcf06e4b0ae9603099bf7918f908d07fb4e4a31af03',
 'src/app/api/showcase-state/cartao/[id]/route.ts':'3943e07f590e734239bf11c91b5c662ed79042d0d2316230fdc8ac8421e15ed3',
 'src/server/demo/showcase-state.ts':'9832f349feb679849897d26e07490566a1f0c1fec48ae387f3bd37bd35c31e6a',
 'src/server/clinical-registration/registration.validation.ts':'84f8c7a560054991e395cb9caf51ba2134ff09933281fd05c50c45e3f6b7e845',
 'src/server/clinical-registration/registration.service.ts':'d00b75ca89faeb40fe66208bda683306d5506daa3450fa7163558fea341749b2',
 'src/features/vitrine-premium/types/atendimento.ts':'0c1e80bb670a4beb58ce2d2503fbb9615ffc0a3675a141b73ddc085e34707221',
 'src/server/iam/unit-scope.ts':'ab03614fd6cbdd0af88e45c4cfcf3653066a2867df157c7ab629aedeffb4bbd2',
 'src/server/iam/registration-access.ts':'1c0e59493b40a3a10513caea00eaaa7f15bf9e6b7a8b68a87c2afdffde716dcc',
 'src/server/courses/certificate.ts':'5036ca9699afa25849abe082ae06e5acc37380d3501e7f4d38a06fd9a77873c6',
 'src/server/courses/progress.service.ts':'fd994a4a492ab1ee5217ce677a1ff19b774f99eceb16be6b162f46e8676b3ed4',
 'src/server/courses/assignment.service.ts':'10ee93c7dfb73eaccc2f111a68046adcf01e8c442843c84fd09463b8c90ead06',
 'src/server/courses/context.ts':'1c9e9efc043ec90ed328ac21a5b5e1bbefa1dfc57bf590ad10c3d663472f8578',
 'src/app/api/courses/[...segments]/route.ts':'055eca342160df606c71c4a561a9c1dadc6ddc2914ce05a38197c76b43bf5677',
 'src/server/iam/system-role-catalog.ts':'12b0ccdfa9ea4561a86280a14020d23957b06d1004bc841b36879e11c5057d80',
 'src/lib/r03-lab.ts':'5d158dc82944149519d92fd41c1e532e30f9e11b09b729b09593069d011163de',

 'deploy/admin-beta/Dockerfile.tools':'3aa3f3d90beff7744062d20a06f8056b150607d71464c112a79b4c3ae73cae66',
 'src/server/email/templates.ts':'af317f0303934d7663c9c10e3893c9550a522c8487d7ddf403f8350fcaf36df2',

 'src/features/vitrine-premium/lib/demo/assessment-presentation.ts':'3ca96db0bf85a70b435832016967a4f5d46d6e137087da0fd751b9e4fd91edd9',
 'src/features/vitrine-premium/lib/demo/meows.ts':'b92450284081533dc14f21cc9d043894db5424f68c2ef7059f62680eecb7e40a',
 'src/features/vitrine-premium/lib/demo/motion.ts':'2d4a7db13c31bda1482ea240d44d1bc2bc968c23f3a52e8581ce7f8487b226bd',
 'src/features/vitrine-premium/types/meows.ts':'0593fedfe1852513d09868e69b921cc37a7932e9913174915d66d467fbca1c0b',
 'src/server/demo/commercial-page-session.ts':'295317b220196ba1b49525a113130fe57e94db643c8d3a49f3e5aadc7d7850cd',
 'src/server/demo/clinical-workspace.ts':'39ce9c53fe4335efe3b596890f0ab9f41bdebd629a325b160cde9b23dba59a04',
 'src/server/demo/clinical-assessment.ts':'92ca219b802ad6a84febdfa7242d29e85484ea31ed64150a70b627bc0dd98c91',
};
test('R03 reviewed source bytes',()=>{for(const [path,hash] of Object.entries(reviewed))assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),hash,path)});
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const require=createRequire(import.meta.url);
const {demoProtocols:catalog,demoProtocolSchema,filterProtocols,emptyProtocolFilters,parseProtocolLocation,protocolHref,protocolTabs,reportedDate}=require('../../src/features/vitrine-premium/lib/protocol-catalog.ts');
const React=require('react'),{renderToStaticMarkup:render}=require('react-dom/server');
const Page=require('../../src/features/vitrine-premium/views/protocolos.tsx').default;
const {DEMO_TOUR_STEPS}=require('../../src/features/vitrine-premium/lib/showcase-tour.ts');
test('exactly three reported, unapproved references; missing PDFs never acquire an URL',()=>{
 assert.equal(catalog.length,3);assert.equal(new Set(catalog.map(p=>p.slug)).size,3);
 for(const p of catalog){assert.equal(p.status,'IN_REVIEW');assert.equal(p.document.availability,'MISSING');assert.equal(p.document.expectedSha256.length,64);assert.ok(!('url' in p.document));}
 const sepse=catalog[2];assert.deepEqual(sepse.codes,['PRT.UPS.007','PRT.DMED.013']);assert.ok(sepse.identificationNote);assert.equal(sepse.reportedReviewDue,undefined);assert.equal(reportedDate(), 'Não informada');
});
test('schema rejects unknown fields, fabricated approval, source URLs, bad hashes and duplicated checklist ids',()=>{
 for(const patch of [{status:'APPROVED'},{unexpected:true},{document:{...catalog[0].document,url:'https://example.invalid/fake.pdf'}},{document:{...catalog[0].document,expectedSha256:'invalid'}},{checklist:[...catalog[0].checklist,catalog[0].checklist[0]]}])assert.equal(demoProtocolSchema.safeParse({...catalog[0],...patch}).success,false);
});
test('search normalizes accents/case and matches code, keyword and combined finite filters',()=>{
 const find=(patch)=>filterProtocols(catalog,{...emptyProtocolFilters,...patch});
 assert.equal(find({query:'PRE ECLAMPSIA'})[0].slug,catalog[0].slug);assert.equal(find({query:'prt umul 003'})[0].slug,catalog[1].slug);
 assert.equal(find({theme:catalog[2].theme,origin:catalog[2].origin,version:catalog[2].version}).length,1);assert.equal(find({query:'inexistente'}).length,0);assert.equal(find({theme:catalog[0].theme,origin:catalog[2].origin}).length,0);assert.equal(find({}).length,3);
});
test('all twelve finite deep links have stable query contracts and preserve the allowed pathname',()=>{
 assert.deepEqual(parseProtocolLocation({}),{view:'library'});
 for(const p of catalog)for(const tab of protocolTabs){const url=new URL(protocolHref(p.slug,tab.id),'https://example.invalid');assert.equal(url.pathname,'/vitrine/protocolos');assert.deepEqual(parseProtocolLocation(Object.fromEntries(url.searchParams)),{view:'detail',slug:p.slug,tab:tab.id});}
 assert.equal(parseProtocolLocation({protocolo:catalog[0].slug}).tab,'visao-geral');
});
test('unknown, duplicated, cross-tenant and traversal query values are denied',()=>{
 for(const query of [{aba:'checklist'},{protocolo:'../registro'},{protocolo:['a','b']},{protocolo:catalog[0].slug,aba:['checklist','fluxograma']},{protocolo:catalog[0].slug,aba:'clinical'},{protocolo:catalog[0].slug,tenant:'real'},{role:'PAP_ADMIN'}])assert.equal(parseProtocolLocation(query),null);
});
test('fourth protocol is accepted by data alone and uses the same renderer and four tabs',()=>{
 const fourth=demoProtocolSchema.parse({...catalog[0],slug:'quarta-referencia-teste',title:'Referência adicional somente de teste',sections:[{id:'teste',title:'Tópico adicional',description:'Referência neutra em preparação.'}]});
 const extended=[...catalog,fourth];assert.equal(parseProtocolLocation({protocolo:fourth.slug},extended).slug,fourth.slug);
 const html=render(React.createElement(Page,{protocols:extended,location:{view:'detail',slug:fourth.slug,tab:'visao-geral'}}));assert.ok(html.includes(fourth.title));assert.ok(html.includes('Tópico adicional'));assert.equal((html.match(/role="tab"/g)||[]).length,4);assert.ok(!catalog.some(p=>p.slug===fourth.slug));
});
test('SSR preserves explicit missing PDF and disables every document action without fake downloads',()=>{
 for(const p of catalog){const html=render(React.createElement(Page,{location:{view:'detail',slug:p.slug,tab:'documento-original'}}));assert.ok(html.includes('PDF original indisponível'));assert.equal((html.match(/disabled=""/g)||[]).length,2);assert.ok(!/download=|href="[^"]*\.pdf|<iframe|<embed/i.test(html));assert.ok(html.includes('Original indisponível neste ambiente'));}
});
test('loading, genuine empty catalogue, error and missing-data states render without false success',()=>{
 for(const [props,text]of [[{state:'loading'},'Carregando biblioteca'],[{state:'error'},'Catálogo indisponível'],[{protocols:[]},'Nenhum documento em preparação'],[{location:{view:'detail',slug:'absent',tab:'checklist'}},'Protocolo não encontrado']])assert.ok(render(React.createElement(Page,props)).includes(text));
});
test('checklist and flow are documentary-only and do not create clinical actions or persistence',()=>{
 const check=render(React.createElement(Page,{location:{view:'detail',slug:catalog[0].slug,tab:'checklist'}}));assert.equal((check.match(/type="checkbox"/g)||[]).length,6);assert.ok(check.includes('sem registro de condutas'));assert.ok(!/fetch\(|localStorage|sessionStorage/.test(readFileSync('src/features/vitrine-premium/views/protocolos.tsx','utf8')));
 const flow=render(React.createElement(Page,{location:{view:'detail',slug:catalog[0].slug,tab:'fluxograma'}}));assert.ok(flow.includes('Mapa navegável do fluxograma'));assert.ok(flow.includes('Figura original'));assert.ok(flow.includes('A animação vai começar'));assert.ok(!/<canvas|<iframe|<embed/.test(flow));assert.ok(!flow.includes('Aguardando PDF original e autorização'));
});
test('derived six-step tutorial does not navigate to paused modules and frozen core is unchanged',()=>{
 assert.equal(DEMO_TOUR_STEPS.length,6);for(const step of DEMO_TOUR_STEPS)assert.ok(!/\/vitrine\/(chat|cursos)/.test(step.path));
 assert.equal(execFileSync('git',['diff','12f67cd','--',...Object.keys(reviewed).map(path=>':(exclude,literal)'+path),'src/features/vitrine-premium/lib/demo','src/features/vitrine-premium/types',':(exclude)src/features/vitrine-premium/lib/demo/data.ts',':(exclude)src/features/vitrine-premium/lib/demo/persistence.ts',':(exclude)src/features/vitrine-premium/types/registration.ts',':(exclude)src/features/vitrine-premium/types/paciente.ts'],{encoding:'utf8'}),'');
});
test('commercial guards remain before query parsing and the original course player stays guarded',()=>{
 const file=readFileSync('src/app/(showcase)/vitrine/[section]/page.tsx','utf8');assert.ok(file.includes('await requireCommercialPageSession({workspace:true})'));assert.ok(file.indexOf('await requireCommercialPageSession({workspace:true})')<file.indexOf('parseProtocolLocation(search)'));assert.ok(file.includes('if(!location)notFound()'));
 const player=readFileSync('src/app/(showcase)/vitrine/aprender/[id]/page.tsx','utf8');assert.ok(player.includes('await requireCommercialPageSession({workspace:true})'));assert.ok(player.includes('ShowcaseUnavailable'));assert.ok(!player.includes('DemoLearning'));
 const commercialMap = 'deploy/admin-beta/routes.commercial.map.conf';
 const syntheticAdditions = [
   'deploy/h47/routes.map.conf','deploy/h47/synthetic-schema.sql','deploy/h47/promote.mjs',
   'src/app/api/showcase-state/route.ts','src/app/api/showcase-state/cartao/[id]/route.ts',
   'src/app/api/showcase-state/documento/[id]/route.ts',
   'src/server/demo/showcase-state.ts','src/server/demo/showcase-card-model.ts','src/server/demo/showcase-cards.ts',
   'src/server/demo/showcase-chart.ts','src/server/demo/showcase-documents.ts',
 ];
 const policyChanges = ['src/proxy.ts','src/lib/admin-beta-policy.ts'];
 for (const p of ['src/server','src/app/api','prisma','deploy','src/app/(app)']) {
   assert.equal(execFileSync('git',['diff','12f67cd','--',...Object.keys(reviewed).map(path=>':(exclude,literal)'+path),p,`:(exclude)${commercialMap}`,
     ...syntheticAdditions.map(path => `:(exclude,literal)${path}`)],{encoding:'utf8'}),'',p);
 }
 const policyDiff = execFileSync('git',['diff','12f67cd','--',...policyChanges],{encoding:'utf8'});
 for (const line of policyDiff.split('\n').filter(line => line.startsWith('-') && !line.startsWith('---'))) {
   assert.ok(line.startsWith('-export function adminBetaPathAllowed(') ||
     line.includes('!adminBetaPathAllowed(path, request.method'),line);
 }
 const frozenMap = execFileSync('git',['show',`12f67cd:${commercialMap}`],{encoding:'utf8'});
 const attendance = '    "HEAD:/vitrine/atendimentos" 1;\n';
 assert.equal(frozenMap.split(attendance).length,2);
 const approvedAgenda = '    "GET:/vitrine/agenda" 1;\n    "HEAD:/vitrine/agenda" 1;\n';
 assert.equal(readFileSync(commercialMap,'utf8'),frozenMap.replace(attendance,attendance + approvedAgenda));
});

test('original-document page deep links are bounded integers and remain exclusive to that tab',()=>{
 for(const p of catalog){assert.deepEqual(parseProtocolLocation({protocolo:p.slug,aba:'documento-original',pagina:String(p.document.reportedPageCount)}),{view:'detail',slug:p.slug,tab:'documento-original',page:p.document.reportedPageCount});}
 for(const value of ['0','-1','01','1.5','1e2','999','NaN',['1','2']])assert.equal(parseProtocolLocation({protocolo:catalog[0].slug,aba:'documento-original',pagina:value}),null);
 assert.equal(parseProtocolLocation({protocolo:catalog[0].slug,aba:'checklist',pagina:'1'}),null);
});

test('private document capabilities cannot redirect the PDF renderer to arbitrary or clinical URLs',()=>{
 const {OriginalDocumentProvider}=require('../../src/features/vitrine-premium/components/protocolos/OriginalDocumentContext.tsx'),{originalDocuments}=require('../../src/features/vitrine-premium/lib/protocol-originals.ts'),d=originalDocuments[0];
 for(const entry of [{...d,url:'/api/clinical/patients',downloadUrl:'/api/clinical/patients'},{...d,slug:'../../api/clinical/patients',url:'/homologacao/documentos/../../api/clinical/patients',downloadUrl:'/homologacao/documentos/../../api/clinical/patients?download=1'},{...d,sha256:'f'.repeat(64),url:'/homologacao/documentos/'+d.slug,downloadUrl:'/homologacao/documentos/'+d.slug+'?download=1'}]){
  const html=render(React.createElement(OriginalDocumentProvider,{documents:[entry]},React.createElement(Page,{location:{view:'detail',slug:d.slug,tab:'documento-original'}})));assert.ok(html.includes('PDF original indisponível'));assert.ok(!html.includes('/api/clinical'));
 }
});
