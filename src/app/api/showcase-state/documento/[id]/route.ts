import { withWorkspaceSession } from '@/server/demo/clinical-workspace'
import { cookies } from 'next/headers'
import type { NextRequest } from 'next/server'

import { loadShowcaseDocument, showcasePersistenceEnabled } from '@/server/demo/showcase-state'
import { SESSION_COOKIE_NAME } from '@/server/security/constants'

export const runtime = 'nodejs'
const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "sandbox; default-src 'none'" }

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!showcasePersistenceEnabled()) return new Response(null, { status: 404, headers })
  try {
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value
    const { id } = await params
    const content = await withWorkspaceSession(token, s => loadShowcaseDocument(s.userId, id))
    if (!content) return new Response(null, { status: 404, headers })
    return new Response(new Uint8Array(content), { headers: {
      ...headers, 'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="documento-sintetico.pdf"',
    } })
  } catch { return new Response(null, { status: 404, headers }) }
}
