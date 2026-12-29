import { createHash } from 'node:crypto'
import type { Prisma } from '@prisma/client'
import { z } from 'zod'
import { validatePdf } from '@/lib/synthetic-pdf'
import { originalDocuments } from '@/features/vitrine-premium/lib/protocol-originals'
import { showcaseStatePath } from '@/features/vitrine-premium/lib/demo/persistence'
import { documentCategories, type ReviewAttachment } from '@/features/vitrine-premium/lib/review-registry'
import { ShowcaseStateError } from './showcase-chart'

export const uploadMetadata = z.strictObject({
  generation: z.uuid(), operationId: z.uuid(), patientId: z.string().max(80),
  name: z.string().regex(/^[\p{L}\p{N} _().-]{1,95}\.pdf$/u).refine(name => !name.includes('..')),
  category: z.enum(documentCategories), groupId: z.uuid().optional(), syntheticConsent: z.literal(true),
})

export async function inspectShowcasePdf(input: unknown, data: Buffer) {
  const parsed = uploadMetadata.safeParse(input)
  if (!parsed.success) throw new ShowcaseStateError(400, 'INVALID_SYNTHETIC_DOCUMENT')
  const sha256 = createHash('sha256').update(data).digest('hex')
  if (originalDocuments.some(document => document.sha256 === sha256)) {
    throw new ShowcaseStateError(403, 'ORIGINAL_DOCUMENT_RESTRICTED')
  }
  try { return { ...parsed.data, data, sha256, pages: await validatePdf(data) } }
  catch { throw new ShowcaseStateError(400, 'INVALID_SYNTHETIC_DOCUMENT') }
}

export async function listShowcaseDocuments(client: Prisma.TransactionClient, scope: string, generation: string): Promise<ReviewAttachment[]> {
  const rows = await client.$queryRaw<Array<{
    id:string; patient_id:string; group_id:string; version:number; name:string; category:ReviewAttachment['category']
    sha256:string; pages:number; archived:boolean; created_at:Date; bytes:number
  }>>`SELECT id,patient_id,group_id,version,name,category,sha256,pages,archived,created_at,octet_length(data) AS bytes
    FROM h47_showcase.documents WHERE scope=${scope} AND generation=${generation}::uuid ORDER BY created_at DESC,id`
  return rows.map(row => {
    const url = showcaseStatePath + '/documento/' + row.id
    return { id: row.id, patientId: row.patient_id, groupId: row.group_id, version: row.version, name: row.name,
      category: row.category, sha256: row.sha256, pages: row.pages, archived: row.archived,
      createdAt: row.created_at.toISOString(), bytes: row.bytes, url, downloadUrl: url + '?download=1' }
  })
}

export async function storeShowcaseDocument(client: Prisma.TransactionClient, scope: string, file: Awaited<ReturnType<typeof inspectShowcasePdf>>) {
  const { generation, operationId, patientId, groupId, name, category, data, sha256, pages } = file
  const [previous] = await client.$queryRaw<{patient_id:string;name:string;category:string;sha256:string;group_id:string}[]>`SELECT patient_id,name,category,sha256,group_id FROM h47_showcase.documents
    WHERE scope=${scope} AND generation=${generation}::uuid AND id=${operationId}::uuid`
  if (previous) {
    if (previous.patient_id !== patientId || previous.name !== name || previous.category !== category ||
        previous.sha256 !== sha256 || (groupId && previous.group_id !== groupId)) {
      throw new ShowcaseStateError(409, 'SYNTHETIC_OPERATION_CONFLICT')
    }
    return false
  }
  const [quota] = await client.$queryRaw<{count:bigint;bytes:bigint}[]>`SELECT count(*) AS count,coalesce(sum(octet_length(data)),0) AS bytes
    FROM h47_showcase.documents WHERE scope=${scope}`
  if (Number(quota.count) >= 200 || Number(quota.bytes) + data.length > 104857600) {
    throw new ShowcaseStateError(409, 'SYNTHETIC_DOCUMENT_LIMIT')
  }
  let version = 1
  if (groupId) {
    const [group] = await client.$queryRaw<{version:number}[]>`SELECT version FROM h47_showcase.documents
      WHERE scope=${scope} AND generation=${generation}::uuid AND patient_id=${patientId} AND group_id=${groupId}::uuid ORDER BY version DESC LIMIT 1`
    if (!group) throw new ShowcaseStateError(404, 'SYNTHETIC_DOCUMENT_NOT_FOUND')
    version = group.version + 1
  }
  await client.$executeRaw`INSERT INTO h47_showcase.documents
    (scope,generation,id,patient_id,group_id,version,name,category,data,sha256,pages)
    VALUES (${scope},${generation}::uuid,${operationId}::uuid,${patientId},${groupId??operationId}::uuid,${version}::int,${name},${category},${data},${sha256},${pages}::int)`
  return true
}
