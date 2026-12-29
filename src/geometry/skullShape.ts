// Signed distance fields in the portrait's local coordinates. The skull is
// generated from these anatomical volumes without an imported model.
type V = readonly [number, number, number]
type Ellipsoid = readonly [V, V]

export const skullBounds = {
  center: [.1, -.18, -.16] as V,
  half: [1.22, 1.55, 1.20] as V,
}

function ellipsoid(x: number, y: number, z: number, center: V, radius: V) {
  const a = (x - center[0]) / radius[0]
  const b = (y - center[1]) / radius[1]
  const c = (z - center[2]) / radius[2]
  return (Math.sqrt(a * a + b * b + c * c) - 1) * Math.min(...radius)
}
function blend(a: number, b: number, width: number) {
  const h = Math.max(width - Math.abs(a - b), 0) / width
  return Math.min(a, b) - h * h * width * .25
}
function capsule(x: number, y: number, z: number, a: V, b: V, r: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]
  const t = Math.max(0, Math.min(1, ((x-a[0])*dx + (y-a[1])*dy + (z-a[2])*dz) / (dx*dx+dy*dy+dz*dz)))
  return Math.hypot(x-a[0]-t*dx, y-a[1]-t*dy, z-a[2]-t*dz) - r
}
const vault: readonly Ellipsoid[] = [
  [[.10,.25,-.43],[.88,.83,.72]],
  [[.10,-.28,-.27],[.72,.52,.62]],
  [[.08,-.49,.15],[.60,.44,.35]],
  [[.08,-.75,.22],[.44,.23,.29]],
  [[.045,-.12,.39],[.105,.32,.15]],
]
const cheek: readonly Ellipsoid[] = [
  [[-.49,-.25,.17],[.27,.14,.23]], [[.71,-.14,.17],[.27,.14,.23]],
  [[-.43,.37,.25],[.39,.105,.17]], [[.52,.49,.25],[.39,.105,.17]],
  [[-.62,-.65,-.14],[.09,.30,.19]], [[.81,-.65,-.14],[.09,.30,.19]],
]
const jaw: readonly V[] = [
  [-.63,-.48,-.21],[-.64,-.82,-.17],[-.60,-1.06,-.07],
  [-.46,-1.25,.09],[-.22,-1.39,.25],[.10,-1.43,.31],
  [.41,-1.39,.25],[.66,-1.25,.09],[.80,-1.06,-.07],
  [.84,-.82,-.17],[.83,-.48,-.21],
]
const arches: readonly (readonly V[])[] = [
  [[-.66,-.19,.22],[-.78,-.20,.02],[-.81,-.16,-.25],[-.71,-.12,-.48]],
  [[.85,-.09,.22],[.97,-.10,.02],[1.00,-.06,-.25],[.91,-.02,-.48]],
]
const teeth = Array.from({ length: 14 }, (_, i) => {
  const angle = (i - 6.5) * .19
  const index = Math.floor(Math.abs(i-6.5))
  return { x: .10 + Math.sin(angle) * .50, z: .43 - (1-Math.cos(angle)) * .56, angle, index }
})
function tooth(x: number, y: number, z: number, tx: number, ty: number, tz: number, angle: number, index: number, lower: boolean) {
  const dx = x-tx, dz = z-tz
  const u = dx*Math.cos(angle) - dz*Math.sin(angle)
  const w = dx*Math.sin(angle) + dz*Math.cos(angle)
  const v = y-ty
  // Rounded crowns with a shallow groove between the molar cusps.
  const width = [.046,.040,.040,.047,.049,.050,.049][index]!
  const root = Math.max(0, Math.min(1, .5 + (lower ? -v : v) / .18))
  const taper = 1 - root * .24
  const a = Math.abs(u / (width*taper))
  const b = Math.abs(v / (lower ? .078 : index === 2 ? .108 : .096))
  const c = Math.abs(w / (.065*taper))
  // Canines narrow toward the biting tip; molars have rounded cusps.
  const tip = index === 2 ? Math.max(0, (lower ? v : -v) / .11) : 0
  const cusp = index > 2 ? .007*Math.cos(u*115)*Math.cos(w*94) : 0
  return (Math.pow(a**4 + b**4 + c**4, .25) - 1)*.047 + tip*Math.abs(u)*.20 + cusp
}
function jawSegment(x: number,y: number,z: number,a: V,b: V,r: number) {
  const scale = (p: V): V => [p[0],p[1]*.74,p[2]*1.26]
  return capsule(x,y*.74,z*1.26,scale(a),scale(b),r)
}
export function skullDistance(x: number, y: number, z: number) {
  if (Math.abs(x-.1)>1.12 || y>1.23 || y< -1.63 || z< -1.23 || z>.72) return .12
  let d = 2
  for (const [c,r] of vault) d=blend(d,ellipsoid(x,y,z,c,r),.085)
  for (const [c,r] of cheek) d=blend(d,ellipsoid(x,y,z,c,r),.07)
  if (y<.15 && y>-.65) {
    for (const arch of arches) for (let i=1;i<arch.length;i++)
      d=blend(d,capsule(x,y,z,arch[i-1]!,arch[i]!,.075),.025)
  }
  // Orbital bowls, sloping inward toward the nasal bridge.
  const left = ellipsoid(x,y,z,[-.43,.105,.49],[.365,.285,.47])
  const right = ellipsoid(x,y,z,[.52,.225,.49],[.375,.29,.47])
  d = -blend(-d, Math.min(left,right), .032)
  // Pear-shaped nasal aperture and the smaller infraorbital foramina.
  const noseWidth = .145 + .07 * Math.max(0, Math.min(1, (-y-.29)/.43))
  const nose = ellipsoid(x,y,z,[.055,-.49,.48],[noseWidth,.255,.37])
  d = -blend(-d,nose,.024)
  // The thin vomer and curled turbinates sit inside the nasal aperture.
  if (y<-.29 && y>-.76 && z<.40 && z>-.05) {
    const septum=ellipsoid(x,y,z,[.055,-.52,.15],[.024,.20,.12])
    const turbinates=Math.min(
      ellipsoid(x,y,z,[-.055,-.57,.12],[.052,.105,.09]),
      ellipsoid(x,y,z,[.16,-.55,.12],[.052,.105,.09]),
    )
    d=blend(d,Math.min(septum,turbinates),.018)
  }
  const foramina = Math.min(
    ellipsoid(x,y,z,[-.53,-.34,.46],[.044,.04,.11]),
    ellipsoid(x,y,z,[.70,-.23,.46],[.044,.04,.11]),
  )
  d = Math.max(d,-foramina)
  if (y<-.30) {
    let mandible=2
    for (let i=1;i<jaw.length;i++)
      mandible=Math.min(mandible,jawSegment(x,y,z,jaw[i-1]!,jaw[i]!,i>3&&i<9?.105:.086))
    mandible=blend(mandible,ellipsoid(x,y,z,[.10,-1.38,.29],[.37,.16,.17]),.055)
    const mental = Math.min(
      ellipsoid(x,y,z,[-.27,-1.33,.40],[.045,.045,.11]),
      ellipsoid(x,y,z,[.47,-1.33,.40],[.045,.045,.11]),
    )
    mandible=Math.max(mandible,-mental)
    d=Math.min(d,mandible)
  }
  if (y<-.72 && y> -1.26 && z>-.08) {
    for (const t of teeth) {
      const stagger = .009*Math.sin(t.angle*12.) + .006*(t.index%2)
      d=Math.min(d,tooth(x,y,z,t.x,-.92+stagger,t.z,t.angle,t.index,false))
      d=Math.min(d,tooth(x,y,z,t.x,-1.13-stagger,t.z-.022,t.angle,t.index,true))
    }
  }
  // Low-amplitude surface irregularity is complemented by finer shader pores.
  const rough = Math.sin(x*37+y*13)*Math.sin(y*31-z*19)*Math.sin(z*29+x*11)
  return d + rough*.0025
}
