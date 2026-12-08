import { cookies } from 'next/headers'
import type { NextRequest } from 'next/server'
import { requireCommercialSession } from '@/server/demo/commercial-access.service'
import { loadShowcaseCard, showcasePersistenceEnabled } from '@/server/demo/showcase-state'
import { SESSION_COOKIE_NAME } from '@/server/security/constants'
import { cardImage, cardPdf, detailedCard, monochromeCard } from '@/lib/pap-gest-renderer'

export const runtime = 'nodejs'
const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' }

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!showcasePersistenceEnabled()) return new Response(null, { status: 404, headers })
  try {
    const { userId } = await requireCommercialSession((await cookies()).get(SESSION_COOKIE_NAME)?.value)
    const { id } = await params
    const result = await loadShowcaseCard(userId, id)
    if (!result) return new Response(null, { status: 404, headers })
    const query = request.nextUrl.searchParams
    const pdf = query.get('format') === 'pdf'
    let bytes = await cardImage(result.ledger, result.card.token)
    if (query.get('detail') === '1') bytes = await detailedCard(bytes, result.card.patientId)
    if (query.get('tone') === 'mono') bytes = await monochromeCard(bytes)
    if (pdf) bytes = await cardPdf(bytes)
    return new Response(new Uint8Array(bytes), { headers: {
      ...headers,
      'Content-Type': pdf ? 'application/pdf' : 'image/png',
      'Content-Disposition': (pdf || query.get('download') === '1' ? 'attachment' : 'inline') +
        '; filename="pap-gest-sintetico.' + (pdf ? 'pdf' : 'png') + '"',
    } })
  } catch {
    return new Response(null, { status: 404, headers })
  }
}
