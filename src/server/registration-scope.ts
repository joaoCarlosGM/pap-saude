import type {Prisma} from '@prisma/client'
import {AccessDeniedError} from './iam/authorization.errors'

// Bind only the exact transaction that locked the workspace and established its
// generation. A different connection, actor scope or database cannot reuse it.
const scopes=new WeakMap<Prisma.TransactionClient,string>()
export async function selectSyntheticGeneration(tx:Prisma.TransactionClient,scope:string,generation:string){
  const [row]=await tx.$queryRaw<{selected:string}[]>`
    SELECT set_config('pap.generation',${generation},true) AS selected
    WHERE current_database()='pap_h47_showcase' AND current_user='pap_h47_runtime'
      AND current_setting('pap.h47_scope',true)=${scope}
      AND EXISTS(SELECT FROM h47_showcase.workspaces WHERE scope=${scope} AND generation=${generation}::uuid)`
  if(!row||row.selected!==generation)throw new AccessDeniedError()
  scopes.set(tx,scope)
}
export function requireSyntheticScope(tx:Prisma.TransactionClient,scope:string){
  if(scopes.get(tx)!==scope)throw new AccessDeniedError()
}
