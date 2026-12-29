import ts from 'typescript'
import {createHash} from 'node:crypto'

// Reviewed source bytes plus exact operation, method and location. No directory exceptions.
const approved=new Map([
  ['src/server/demo/showcase-documents.ts',{digest:'c9c7c5147ded0115302186b5c9cd934c5d2b3d375dbf989fa62de3e53c0b8f93',operations:[
    [28, "$queryRaw", "listar"],
    [43, "$queryRaw", "conferir repetição"],
    [52, "$queryRaw", "cota por escopo"],
    [59, "$queryRaw", "última versão"],
    [64, "$executeRaw", "anexar"],
  ]}],
  ['src/server/demo/showcase-state.ts',{digest:'9832f349feb679849897d26e07490566a1f0c1fec48ae387f3bd37bd35c31e6a',operations:[
    [10, "Pool", "pool isolado"],
    [120, "$queryRaw", "revisão de anexo"],
    [131, "$queryRaw", "ler anexo"],
    [153, "$queryRaw", "contrato e papel"],
    [158, "$queryRaw", "escopo e ator"],
    [160, "$queryRaw", "trigger de auditoria"],
    [164, "$executeRaw", "inicializar"],
    [166, "$queryRaw", "bloquear linha"],
    [244, "$executeRaw", "arquivar"],
    [268, "$queryRaw", "gravar revisão"],
  ]}],
  ['src/server/demo/workspace-longitudinal.ts',{digest:'778e00a2f4077612f10448c6394f61ea18ea6d05201f1c5868b4ec364d2d4c8b',operations:[
    [11, "$executeRaw", "registrar evento"],
    [19, "$queryRaw", "ler versões e agenda"],
    [32, "$queryRaw", "ler perfil"],
    [37, "$executeRaw", "gravar perfil"],
  ]}],
  ['src/server/demo/workspace-records.ts',{digest:'f5dcab2c93f615d6b49f13083f4a664342f0e91a134fc16999b3661f0e92925c',operations:[
    [46, "$queryRaw", "última versão de paciente"],
    [72, "$queryRaw", "referências"],
    [78, "$executeRaw", "registrar versão"],
    [109, "$executeRaw", "vincular consulta"],
    [119, "$executeRaw", "anexar extensão"],
    [130, "$executeRaw", "anexar SOAP"],
    [146, "$queryRaw", "ler consultas"],
    [154, "$queryRaw", "ler SOAP"],
  ]}],
  ['src/server/registration-scope.ts',{digest:'e2c461b2f4901537a4cd9b3d4394daced2475c5b0ae77f9520527f20d59ac308',operations:[
    [8, "$queryRaw", "vincular geração"],
  ]}],
])
export const workspacePaths=Object.freeze([...approved.keys()])
export function auditWorkspace(path,source){
  const pin=approved.get(path)
  if(!pin||createHash('sha256').update(source).digest('hex')!==pin.digest)throw Error('SQL_SOURCE_CHANGED')
  const tree=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true)
  if(tree.parseDiagnostics.length)throw Error('SQL_PARSE_FAILED')
  const allowed=new Map(pin.operations.map(([line,method])=>[line,method]))
  const matches=new Set()
  function accept(node,method){
    const line=tree.getLineAndCharacterOfPosition(node.getStart(tree)).line+1
    if(allowed.get(line)!==method||matches.has(line))throw Error('SQL_OPERATION_CHANGED')
    matches.add(line)
  }
  function visit(node){
    if(ts.isImportDeclaration(node)&&node.moduleSpecifier.text==='pg'){
      if(node.getText(tree)!=="import { Pool } from 'pg'")throw Error('INVALID_DRIVER')
      accept(node,'Pool')
    }
    if(ts.isIdentifier(node)&&/^\$(queryRaw|executeRaw)/.test(node.text)){
      const access=node.parent,call=access.parent
      if(!ts.isPropertyAccessExpression(access)||!['client','tx'].includes(access.expression.getText(tree))||
         !ts.isTaggedTemplateExpression(call)||call.tag!==access)throw Error('UNTAGGED_SQL')
      accept(node,node.text)
    }
    ts.forEachChild(node,visit)
  }
  visit(tree)
  if(matches.size!==allowed.size)throw Error('SQL_OPERATION_MISSING')
  return matches
}
