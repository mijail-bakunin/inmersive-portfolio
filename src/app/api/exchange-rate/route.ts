export const dynamic = 'force-dynamic'

type JsonRecord = Record<string, unknown>

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function property(value: JsonRecord, name: string): unknown {
  const key = Object.keys(value).find((candidate) => candidate.toLowerCase() === name.toLowerCase())
  return key ? value[key] : undefined
}

function parseRate(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  const normalized = trimmed.includes(',')
    ? trimmed.replace(/\./g, '').replace(',', '.')
    : trimmed.replace(/,/g, '')
  const parsed = Number(normalized)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

export async function GET() {
  try {
    const response = await fetch('https://www.bna.com.ar/Mobile/CotizadorMobile', {
      cache: 'no-store',
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) return Response.json({ error: 'Banco Nación rate unavailable' }, { status: 502 })

    const data: unknown = await response.json()
    if (!isRecord(data))
      return Response.json({ error: 'Unexpected Banco Nación response' }, { status: 502 })
    const notes = property(data, 'Billetes')
    if (!Array.isArray(notes))
      return Response.json({ error: 'Banco Nación quote not found' }, { status: 502 })

    const dollar = notes.find(
      (item) =>
        isRecord(item) &&
        /d[oó]lar\s+u\.?\s*s\.?\s*a/i.test(String(property(item, 'descripcion') ?? '')),
    )
    if (!isRecord(dollar))
      return Response.json({ error: 'Banco Nación USD quote not found' }, { status: 502 })

    const rate = parseRate(property(dollar, 'venta'))
    if (!rate) return Response.json({ error: 'Banco Nación USD quote is invalid' }, { status: 502 })

    const asOf = property(data, 'FechaBilletes') ?? property(data, 'UltimaActualizacion')
    return Response.json({ rate, asOf: typeof asOf === 'string' ? asOf : null })
  } catch {
    return Response.json({ error: 'Banco Nación rate unavailable' }, { status: 502 })
  }
}
