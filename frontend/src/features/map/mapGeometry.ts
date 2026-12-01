export type Point = [number, number]
export type Geometry = Point[][][] // polygons -> rings -> positions; holes retained
export type View = { center: Point; zoom: number }

export function project([lng, lat]: Point, zoom: number): Point {
  const scale = 256 * 2 ** zoom
  const phi = Math.max(-85, Math.min(85, lat)) * Math.PI / 180
  return [(lng + 180) / 360 * scale, (1 - Math.log(Math.tan(phi) + 1 / Math.cos(phi)) / Math.PI) / 2 * scale]
}
export function unproject([x, y]: Point, zoom: number): Point {
  const scale = 256 * 2 ** zoom
  return [x / scale * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * y / scale))) * 180 / Math.PI]
}
export function screen(point: Point, view: View, width: number, height: number): Point {
  const p = project(point, view.zoom), c = project(view.center, view.zoom)
  return [p[0] - c[0] + width / 2, p[1] - c[1] + height / 2]
}
export function parseBoundary(value: unknown): Geometry | null {
  if (typeof value !== 'string' || value.length > 8_000_000) return null
  let source = value.trim()
  const srid = source.match(/^SRID\s*=\s*(\d+)\s*;\s*/i)
  if (srid) { if (!['4326', '4490'].includes(srid[1])) return null; source = source.slice(srid[0].length) }
  const prefix = source.match(/^(MULTIPOLYGON|POLYGON)\s*/i)
  if (!prefix) return null
  source = source.slice(prefix[0].length)
  let cursor = 0, count = 0
  const space = () => { while (cursor < source.length && /\s/.test(source[cursor])) cursor++ }
  const next = () => { space(); return source[cursor] }
  const numberPattern = /[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?/iy
  const number = () => {
    space()
    numberPattern.lastIndex = cursor
    const match = numberPattern.exec(source)
    if (!match) throw new Error('invalid')
    cursor += match[0].length
    return Number(match[0])
  }
  const group = (depth: number): unknown[] => {
    if (depth > 3 || next() !== '(') throw new Error('invalid')
    cursor++
    const result: unknown[] = []
    while (cursor < source.length) {
      if (next() === '(') result.push(group(depth + 1))
      else {
        const point: Point = [number(), number()]
        if (++count > 150_000 || !point.every(Number.isFinite) || Math.abs(point[0]) > 180 || Math.abs(point[1]) > 85) throw new Error('invalid')
        result.push(point)
      }
      const delimiter = next(); cursor++
      if (delimiter === ')') return result
      if (delimiter !== ',') throw new Error('invalid')
    }
    throw new Error('invalid')
  }
  try {
    const parsed = group(0); space()
    if (cursor !== source.length) return null
    const polygons = prefix[1].toUpperCase() === 'POLYGON' ? [parsed] : parsed
    if (!polygons.length) return null
    for (const polygon of polygons) {
      if (!Array.isArray(polygon) || !polygon.length) return null
      for (const ring of polygon) {
        if (!Array.isArray(ring) || ring.length < 3 || !ring.every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))) return null
        if (ring[0][0] !== ring.at(-1)[0] || ring[0][1] !== ring.at(-1)[1]) ring.push([...ring[0]])
        if (ring.length < 4) return null
      }
    }
    return polygons as Geometry
  } catch { return null }
}
export function geometryPath(geometry: Geometry, view: View, width: number, height: number): string {
  return geometry.flatMap(polygon => polygon.map(ring => ring.map((p, i) => {
    const [x, y] = screen(p, view, width, height)
    return `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`
  }).join('') + 'Z')).join('')
}
