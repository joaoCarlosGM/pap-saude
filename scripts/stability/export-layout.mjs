import {readFileSync,writeFileSync,mkdirSync,linkSync,openSync,readSync,closeSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {hash,verifyLayout} from './oci-review.mjs'

// Read Docker's own export without reserializing the image configuration.
const [source,target,revision,id]=process.argv.slice(2)
const entries=JSON.parse(readFileSync(join(source,'manifest.json'),'utf8'))
assert.equal(entries.length,1)
const [{Config,Layers}]=entries
const blobs=join(target,'blobs','sha256')
mkdirSync(blobs,{recursive:true})
async function copy(name,mediaType){
  assert.match(name,/^blobs\/sha256\/[0-9a-f]{64}$/)
  const path=join(source,name)
  const desc=await hash(path)
  const hex=desc.digest.slice(7)
  assert.equal(name,'blobs/sha256/'+hex)
  if(mediaType.endsWith('.tar')){
    const fd=openSync(path,'r')
    const header=Buffer.alloc(4)
    try{readSync(fd,header,0,4,0)}finally{closeSync(fd)}
    if(header.readUInt16BE(0)===0x1f8b)mediaType+='+gzip'
    else if(header.readUInt32BE(0)===0x28b52ffd)mediaType+='+zstd'
  }
  try{linkSync(path,join(blobs,hex))}catch(error){if(error.code!=='EEXIST')throw error}
  return {...desc,mediaType}
}
const config=await copy(Config,'application/vnd.oci.image.config.v1+json')
assert.equal(config.digest,id)
const layers=[]
for(const name of Layers)layers.push(await copy(name,'application/vnd.oci.image.layer.v1.tar'))
const mediaType='application/vnd.oci.image.manifest.v1+json'
const manifest=Buffer.from(JSON.stringify({schemaVersion:2,mediaType,config,layers}))
const hex=createHash('sha256').update(manifest).digest('hex')
writeFileSync(join(blobs,hex),manifest,{flag:'wx'})
writeFileSync(join(target,'oci-layout'),JSON.stringify({imageLayoutVersion:'1.0.0'}))
writeFileSync(join(target,'index.json'),JSON.stringify({schemaVersion:2,mediaType:'application/vnd.oci.image.index.v1+json',
  manifests:[{mediaType,size:manifest.length,digest:'sha256:'+hex,platform:{architecture:'amd64',os:'linux'}}]}))
await verifyLayout(target,revision,id)

