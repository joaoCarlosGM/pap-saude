import { createHash } from 'node:crypto'
import { showcaseStatePath } from '@/features/vitrine-premium/lib/demo/persistence'
import type { ReviewCard } from '@/features/vitrine-premium/lib/review-registry'

export type StoredCard = {
  id: string
  patientId: string
  token: string
  issuedAt: string
  expiresAt: string
  revokedAt: string | null
}

export function v5Uuid(namespace: string, value: string) {
  const bytes = createHash('sha1').update(Buffer.from(namespace.replaceAll('-', ''), 'hex')).update(value).digest()
  bytes[6] = (bytes[6] & 15) | 80
  bytes[8] = (bytes[8] & 63) | 128
  const hex = bytes.subarray(0, 16).toString('hex')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}

export function syntheticCardView({ id, patientId, issuedAt, expiresAt, revokedAt }: StoredCard): ReviewCard {
  const url = showcaseStatePath + '/cartao/' + id
  return { id, patientId, issuedAt, expiresAt, revokedAt, revoked: !!revokedAt, url, downloadUrl: url + '?download=1' }
}
