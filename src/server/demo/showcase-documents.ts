import { createHash } from 'node:crypto'
import type { PoolClient } from 'pg'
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

export async function listShowcaseDocuments(client: PoolClient, scope: string, generation: string): Promise<ReviewAttachment[]> {
  const { rows } = await client.query(`SELECT id,patient_id,group_id,version,name,category,sha256,pages,archived,created_at,octet_length(data) AS bytes
    FROM h47_showcase.documents WHERE scope=$1 AND generation=$2 ORDER BY created_at DESC,id`, [scope, generation])
  return rows.map(row => {
    const url = showcaseStatePath + '/documento/' + row.id
    return { id: row.id, patientId: row.patient_id, groupId: row.group_id, version: row.version, name: row.name,
      category: row.category, sha256: row.sha256, pages: row.pages, archived: row.archived,
      createdAt: row.created_at.toISOString(), bytes: row.bytes, url, downloadUrl: url + '?download=1' }
  })
}

export async function storeShowcaseDocument(client: PoolClient, scope: string, file: Awaited<ReturnType<typeof inspectShowcasePdf>>) {
  const { generation, operationId, patientId, groupId, name, category, data, sha256, pages } = file
  const { rows: [previous] } = await client.query(`SELECT patient_id,name,category,sha256,group_id FROM h47_showcase.documents
    WHERE scope=$1 AND generation=$2 AND id=$3`, [scope, generation, operationId])
  if (previous) {
    if (previous.patient_id !== patientId || previous.name !== name || previous.category !== category ||
        previous.sha256 !== sha256 || (groupId && previous.group_id !== groupId)) {
      throw new ShowcaseStateError(409, 'SYNTHETIC_OPERATION_CONFLICT')
    }
    return false
  }
  const { rows: [quota] } = await client.query(`SELECT count(*) AS count,coalesce(sum(octet_length(data)),0) AS bytes
    FROM h47_showcase.documents WHERE scope=$1`, [scope])
  if (Number(quota.count) >= 200 || Number(quota.bytes) + data.length > 104857600) {
    throw new ShowcaseStateError(409, 'SYNTHETIC_DOCUMENT_LIMIT')
  }
  let version = 1
  if (groupId) {
    const { rows: [group] } = await client.query(`SELECT version FROM h47_showcase.documents
      WHERE scope=$1 AND generation=$2 AND patient_id=$3 AND group_id=$4 ORDER BY version DESC LIMIT 1`, [scope,generation,patientId,groupId])
    if (!group) throw new ShowcaseStateError(404, 'SYNTHETIC_DOCUMENT_NOT_FOUND')
    version = group.version + 1
  }
  await client.query(`INSERT INTO h47_showcase.documents
    (scope,generation,id,patient_id,group_id,version,name,category,data,sha256,pages)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, [scope,generation,operationId,patientId,groupId??operationId,version,name,category,data,sha256,pages])
  return true
}
