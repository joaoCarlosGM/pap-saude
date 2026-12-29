// Local engineering workstation only. Never starts or promotes a release.
import {execFileSync} from 'node:child_process'
import {randomBytes} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,mkdirSync,lstatSync} from 'node:fs'
import {createServer} from 'node:net'
import {assertDockerEndpoint} from '../local/policy.mjs'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'

const run=(cmd,args,options={})=>execFileSync(cmd,args,{encoding:'utf8',stdio:'inherit',...options})
const docker=(...args)=>run('docker',args,{stdio:'pipe'}).trim()
const app=(cmd,env=process.env)=>run(process.execPath,['scripts/local/dev.mjs','--profile=r03-close',cmd],{env})
const root='.local/r03-stores'
const image='postgres:16-alpine@sha256:721873c34ceb9f8d8fc265984940dc982404c105f19ad51be9fdc5970a6080ea'
const stores=[['commercial',16437],['clinical',16438]]
async function available(port) {
  await new Promise((resolve,reject)=>{
    const s=createServer()
    s.once('error',reject)
    s.listen(port,'127.0.0.1',()=>s.close(resolve))
  })
}
async function store(kind,port) {
  const name='pap-r03-close-'+kind
  const file=root+'/'+kind+'.json'
  const existing=docker('ps','-aq','--filter','name=^/'+name+'$')
  if(!existing){
    await available(port)
    assert(!existsSync(file),'Configuração anterior sem contêiner. Verificar backup e não sobrescrever.')
    const hex=()=>randomBytes(32).toString('hex')
    writeFileSync(file,JSON.stringify({owner:hex(),runtime:hex(),id:hex()}),{flag:'wx',mode:0o600})
  }
  assert(lstatSync(file).isFile() && !(lstatSync(file).mode&0o077))
  const config=JSON.parse(readFileSync(file,'utf8'))
  assert(Object.values(config).every(v=>/^[a-f0-9]{64}$/.test(v)))
  if(!existing){
    run('docker',['run','-d','--name',name,'--label','pap.r03='+config.id,'-p','127.0.0.1:'+port+':5432',
      '-e','POSTGRES_PASSWORD','-e','POSTGRES_DB=pap_h47_showcase','-e','POSTGRES_USER=pap_h47_owner',
      image],{env:{...process.env,POSTGRES_PASSWORD:config.owner}})
  }
  const [c]=JSON.parse(docker('inspect',name))
  assert.equal(c.Config.Labels['pap.r03'],config.id)
  assert.equal(c.Config.Image,image)
  assert.deepEqual(c.HostConfig.PortBindings,{'5432/tcp':[{HostIp:'127.0.0.1',HostPort:String(port)}]})
  if(!c.State.Running)docker('start',c.Id)
  const sql=(query)=>run('docker',['exec','-i',c.Id,'psql','-XAtq','-v','ON_ERROR_STOP=1','-U','pap_h47_owner','-d','pap_h47_showcase'],{input:query,stdio:'pipe'}).trim()
  for(let i=0;i<60;i++){
    try{docker('exec',c.Id,'pg_isready','-h','127.0.0.1','-U','pap_h47_owner','-d','pap_h47_showcase');break}
    catch{await delay(500)}
  }
  if(!existing)sql("CREATE ROLE pap_h47_runtime LOGIN PASSWORD '"+config.runtime+"';\n"+readFileSync('deploy/h47/synthetic-schema.sql','utf8'))
  assert.equal(sql('SELECT version FROM h47_showcase.contract'),'1')
  sql(readFileSync('scripts/stability/002-workspace-audit.sql','utf8'))
  sql(readFileSync('scripts/stability/003-clinical.sql','utf8'))
  sql(readFileSync('scripts/stability/004-longitudinal.sql','utf8'))
  return 'postgresql://pap_h47_runtime:'+config.runtime+'@127.0.0.1:'+port+'/pap_h47_showcase'
}

async function start(){
  assert(!process.env.DATABASE_URL && !process.env.PAP_ADMIN_BETA_ONLY && !process.env.PAP_H47_DATABASE_URL_FILE)
  assertDockerEndpoint(process.env.DOCKER_HOST||JSON.parse(docker('context','inspect'))[0].Endpoints.docker.Host)
  const action=process.argv[2]??'start'
  assert(['check','start','seed','stop','diagnose','mail'].includes(action))
  if(action==='mail')return run(process.execPath,['scripts/local/dev.mjs','--profile=r03-close','mail',...process.argv.slice(3)])
  if(action==='stop'||action==='diagnose'){
    const owned=[]
    for(const [kind,port] of stores){
      const name='pap-r03-close-'+kind
      if(!docker('ps','-aq','--filter','name=^/'+name+'$'))continue
      const [c]=JSON.parse(docker('inspect',name))
      const file=root+'/'+kind+'.json'
      assert(lstatSync(root).isDirectory() && lstatSync(file).isFile())
      const id=JSON.parse(readFileSync(file,'utf8')).id
      assert.match(id,/^[0-9a-f]{64}$/)
      assert.equal(c.Config.Labels['pap.r03'],id)
      assert.equal(c.Config.Image,image)
      assert.deepEqual(c.HostConfig.PortBindings,{'5432/tcp':[{HostIp:'127.0.0.1',HostPort:String(port)}]})
      console.log(kind,port,c.State.Status)
      if(c.State.Running)owned.push(c.Id)
    }
    if(action==='stop'){
      app('stop')
      for(const id of owned)docker('stop',id)
    }
    return
  }
  assert.equal(process.arch,'x64')
  assert.equal(process.platform,'linux')
  assert.equal(process.versions.node.split('.')[0],'24')
  console.log('Node',process.version,'npm',run('npm',['--version'],{stdio:'pipe'}).trim(),'Compose',docker('compose','version','--short'))
  assert.equal(docker('version','--format','{{.Server.Arch}}'),'amd64')
  await available(3860)
  for(const [kind,port] of [['iam',16436],...stores]){
    const name=kind==='iam'?'pap-r03-close-db':'pap-r03-close-'+kind
    if(!docker('ps','-aq','--filter','name=^/'+name+'$'))await available(port)
  }
  if(process.argv[2]==='check'){
    console.log('Docker local e porta 3860 livre neste instante. Nenhum serviço iniciado.')
    return
  }
  assert(process.stdin.isTTY,'Use um terminal interativo.')
  app('init')
  app('start')
  app('migrate')
  mkdirSync(root,{recursive:true,mode:0o700})
  assert(lstatSync(root).isDirectory() && !(lstatSync(root).mode&0o077))
  const urls=[]
  for(const [kind,port] of stores)urls.push(await store(kind,port))
  if(!existsSync(root+'/admin-iniciado')){
    app(action==='seed'?'seed':'admin')
    writeFileSync(root+'/admin-iniciado','1',{flag:'wx',mode:0o600})
  }
  app('dev',{...process.env,PAP_R03_LAB:'1',PAP_H47_DATABASE_URL:urls[0],PAP_R03_CLINICAL_URL:urls[1]})
}
start().catch(error=>{
  console.error('Laboratório interrompido. Confira Docker local, portas e recursos privados. Código:',error.code??'LOCAL_SETUP')
  process.exitCode=1
})
