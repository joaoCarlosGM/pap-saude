import { requireWorkspaceSession, withWorkspaceSession } from '@/server/demo/clinical-workspace'
import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'
import { CommercialAccessError } from '@/server/demo/commercial-access.service'
import { showcasePersistenceEnabled, ShowcaseStateError, showcaseState, uploadShowcaseDocument } from '@/server/demo/showcase-state'
import { assertTrustedRequestOrigin } from '@/server/auth/http-auth'
import { SESSION_COOKIE_NAME } from '@/server/security/constants'

export const runtime = 'nodejs'
const headers = { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' }
const failure = (status: number, error: string) => NextResponse.json({ error }, { status, headers })
const limit = 65536

export async function GET(request: NextRequest) {
  if (!showcasePersistenceEnabled() || request.nextUrl.search) return failure(404, 'NOT_FOUND')
  try {
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value
    return NextResponse.json(await withWorkspaceSession(token, s => showcaseState(s.userId)), { headers })
  } catch (error) {
    if (error instanceof CommercialAccessError || error instanceof ShowcaseStateError) return failure(error.status, error.message)
    return failure(503, 'SYNTHETIC_STORE_UNAVAILABLE')
  }
}

export async function POST(request: NextRequest) {
  if (!showcasePersistenceEnabled() || request.nextUrl.search) return failure(404, 'NOT_FOUND')
  try { assertTrustedRequestOrigin(request) }
  catch { return failure(403, 'ACCESS_DENIED') }
  const contentType = request.headers.get('content-type')
  if (contentType !== 'application/json' && contentType !== 'application/pdf') return failure(415, 'INVALID_CONTENT_TYPE')
  const pdf = contentType === 'application/pdf'
  try {
    const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value
    const session = await requireWorkspaceSession(token)
    const body = request.body?.getReader()
    if (!body) return failure(400, 'INVALID_BODY')
    const chunks: Uint8Array[] = []
    let size = 0
    for (;;) {
      const { done, value } = await body.read()
      if (done) break
      size += value.length
      if (size > (pdf ? 5242880 : limit)) { await body.cancel(); return failure(413, 'BODY_TOO_LARGE') }
      chunks.push(value)
    }
    if (pdf) {
      let metadata: unknown
      try { metadata = JSON.parse(decodeURIComponent(request.headers.get('x-pap-synthetic-document') ?? '')) }
      catch { return failure(400, 'INVALID_SYNTHETIC_DOCUMENT') }
      return NextResponse.json(await withWorkspaceSession(token, s => uploadShowcaseDocument(s.userId, metadata, Buffer.concat(chunks)), session.userId), { headers })
    }
    let input: unknown
    try { input = JSON.parse(Buffer.concat(chunks).toString('utf8')) }
    catch { return failure(400, 'INVALID_BODY') }
    return NextResponse.json(await withWorkspaceSession(token, s => showcaseState(s.userId, input), session.userId), { headers })
  } catch (error) {
    if (error instanceof CommercialAccessError || error instanceof ShowcaseStateError) return failure(error.status, error.message)
    return failure(503, 'SYNTHETIC_STORE_UNAVAILABLE')
  }
}
