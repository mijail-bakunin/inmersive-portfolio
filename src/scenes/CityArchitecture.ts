import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { type Kit, type V } from '@/geometry/kit'
import { cityReliefMaterial } from './CityFacades'
import { type CityAssets } from '@/scene/assets.js'

export function cityArchitecture(k: Kit, concrete: T.Material, steel: T.Material, facades: T.MeshStandardMaterial[], assets: CityAssets) {
  const dark = new T.MeshStandardMaterial({ color: 0x20282e, metalness: .5, roughness: .47 })
  const glass = new T.MeshStandardMaterial({ color: 0x243b45, metalness: .35, roughness: .22 })
  const edge = k.flat([.018,.09,.11])
  const amber = k.flat([.52,.21,.055])
  const slab = k.geometry('city-bevel-slab', () => new RoundedBoxGeometry(1, 1, 1, 2, .045))
  const matrix = new T.Matrix4()
  const blocks: [V,V][] = [], windows: [V,V][] = [], trims: [V,V][] = []
  // Jointed formwork gives the inner walls a continuous concrete surface.
  const cladding: [V,V][] = []
  const liftCars: T.Group[] = []
  for (const [x,h,dir] of [[-28.1,41,1],[-15.8,39,-1]] as [number,number,number][]) {
    const wallX = x + dir * 2.79
    for (let y = 1.8; y < h - 1; y += 3.55) {
      for (const z of [1.22, 3.73, 6.24, 8.75]) {
        cladding.push([[wallX + dir * .045, y, z], [.1, 3.48, 2.44]])
      }
    }
    for (const z of [1.2, 8.7]) {
      const rig = k.group([wallX + dir * .19, 0, z])
      rig.rotation.y = dir * Math.PI / 2
      for (const dx of [-.34, .34]) k.box([dx,h/2,0], [.07,h-.4,.1], steel, rig)
      const car = k.group([0,0,.25], rig)
      k.box([0,0,0], [.85,1.38,.43], dark, car)
      k.box([0,.07,.225], [.67,.95,.035], glass, car)
      k.box([0,.54,.25], [.6,.045,.04], edge, car)
      k.box([0,.07,.25], [.035,.95,.04], steel, car)
      liftCars.push(car)
    }
  }
  k.boxes(cladding, concrete)
  // Cast reliefs frame the entrance to the maze.
  k.plane([-22, 3.65, -3.96], 5.55, .48, reliefEntrance(assets))
  for (const x of [-24.65, -19.35]) k.plane([x, 1.85, -3.96], .47, 3.5, reliefEntrance(assets))
  // Inset cast-concrete reliefs and glazed bays on the walls closest to the lens.
  const relief = cityReliefMaterial(assets)
  const wallFacades = facades.map((source) => {
    const material = source.clone()
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vec3(.35,.40,.44);
      `)
    }
    material.customProgramCacheKey = () => 'city-wall-photo'
    return material
  })
  // Batch the nearby panels so the close-up remains inexpensive to render.
  const panelFrames: T.Matrix4[] = []
  const panelFaces: T.Matrix4[][] = [[],[],[],[]]
  const panelMatrix = new T.Object3D()
  function panelTransform(x: number, y: number, z: number, dir: number, w: number, h: number, d: number) {
    panelMatrix.position.set(x,y,z)
    panelMatrix.rotation.y = dir * Math.PI/2
    panelMatrix.scale.set(w,h,d)
    panelMatrix.updateMatrix()
    return panelMatrix.matrix.clone()
  }
  for (const [x,h,dir] of [[-28.1,41,1],[-15.8,39,-1]] as [number,number,number][]) {
    const wallX = x + dir * 2.79
    for (let level = 0; level < Math.floor(h/3.55); level++) {
      for (let lane = 0; lane < 2; lane++) {
        const z = lane ? 6.24 : 3.73, y = 1.8 + level*3.55
        const isRelief = (level + lane * 2) % 4 === 0
        panelFrames.push(panelTransform(wallX + dir*.13,y,z,dir,2.27,3.24,.09))
        if (isRelief) {
          panelFaces[3]!.push(panelTransform(wallX + dir*.185,y,z,dir,2.15,1.21,1))
        } else {
          panelFaces[(level+lane)%3]!.push(panelTransform(wallX + dir*.185,y,z,dir,2.15,3.12,1))
        }
      }
    }
  }
  const frames = new T.InstancedMesh(k.geometry('box', () => new T.BoxGeometry()), steel, panelFrames.length)
  panelFrames.forEach((m,i) => frames.setMatrixAt(i,m))
  k.root.add(frames)
  const panelMats = [...wallFacades, relief]
  panelFaces.forEach((list,i) => {
    const faces = new T.InstancedMesh(k.geometry('plane', () => new T.PlaneGeometry()), panelMats[i]!, list.length)
    list.forEach((m,j) => faces.setMatrixAt(j,m))
    k.root.add(faces)
  })
  k.ticks.push((time) => {
    liftCars.forEach((car, i) => {
      car.position.y = 1.4 + (1 - Math.cos(time * (.105 + i * .009) + i * 1.7)) * .5 * 36
    })
  })
  // Cantilevers, recessed glazing and deep shadow joints articulate the two canyon walls.
  for (const [x,h,dir] of [[-28.1,41,1],[-15.8,39,-1]] as [number,number,number][]) {
    for (let level = 0; level < 5; level++) {
      const y = 3.1 + level * 7.15 + (dir > 0 ? 0 : 1.8)
      const offset = (level % 2 ? -.55 : .55) * dir
      const width = 3.7 + (level % 3) * .67
      blocks.push([[x + offset, y, 10.65], [width, .47, 2.05]])
      k.plane([x + offset, y, 11.685], width-.16, .36, relief)
      blocks.push([[x + offset, y + 2.2, 10.65], [width + .17, .34, 2.05]])
      windows.push([[x + offset, y + 1.2, 10.46], [width - .25, 1.7, 1.35]])
      trims.push([[x + offset, y + .27, 11.69], [width - .13, .05, .045]])
      for (let j = 0; j < 5; j++) {
        const px = x + offset - width / 2 + .28 + j * (width - .56) / 4
        k.box([px, y + 1.25, 11.16], [.07, 1.75, .12], steel)
      }
      // Exposed diagonal supports beneath each projecting volume.
      for (const s of [-1,1]) {
        const brace = k.box([x + offset + s * width * .32, y - .56, 10.65], [.2, 1.4, .3], steel)
        brace.rotation.x = -.52
      }
    }
    // Slender ribs and intermittent circular vents on the inner face.
    const wallX = x + dir * 2.79
    for (const z of [1.0, 2.2, 7.8, 9.0]) {
      k.box([wallX, h / 2, z], [.2, h - .2, .16], concrete)
    }
    for (const y of [6.3, 16.5, 26.7, 35.5]) {
      const vent = k.tube([wallX + dir * .12, y, 8.05], .58, .26, dark, k.root, 24)
      vent.rotation.z = Math.PI / 2
      for (let j = -2; j <= 2; j++)
        k.box([wallX + dir * .28, y + j * .16, 8.05], [.055, .035, .85 - Math.abs(j) * .12], steel)
    }
  }
  const inst = new T.InstancedMesh(slab, concrete, blocks.length)
  blocks.forEach(([p,s],i) => { matrix.makeScale(...s).setPosition(...p); inst.setMatrixAt(i,matrix) })
  k.root.add(inst)
  k.boxes(windows, facades[0]!)
  k.boxes(trims, edge)

  // A service bridge behind the flight path, with a visible steel truss.
  for (const y of [10.4, 24.8]) {
    const z = -.4
    k.box([-22, y, z], [7.6, .34, 1.15], concrete)
    k.box([-22, y + 1.12, z + .49], [7.6, .09, .09], steel)
    k.box([-22, y + .16, z + .54], [7.6, .05, .04], amber)
    for (let j = 0; j < 8; j++) {
      const x = -25.5 + j
      const brace = k.box([x, y + .66, z + .49], [.07, 1.38, .07], steel)
      brace.rotation.z = j % 2 ? -.62 : .62
    }
  }
  // Flexible utility lines span the gap, away from the camera path.
  for (const y of [7.3, 19.2, 31.5]) {
    for (const z of [.2, 1.1]) {
      const curve = new T.CatmullRomCurve3([
        new T.Vector3(-25.4,y,z), new T.Vector3(-23.6,y-.5,z),
        new T.Vector3(-20.6,y-.5,z), new T.Vector3(-18.5,y,z),
      ])
      k.mesh(new T.TubeGeometry(curve, 20, .025, 6, false), dark, [0,0,0], [1,1,1])
    }
  }
  // Street canopies and supports keep the plaza at human scale.
  for (const [x,z] of [[-30.8,10.4],[-14.9,10.4],[-32,-2.4],[-12,-2.4]] as [number,number][]) {
    const canopy = k.box([x,2.8,z + .65], [3.2,.14,1.5], steel)
    canopy.rotation.x = -.12
    k.box([x,2.71,z + 1.36], [2.9,.055,.06], edge)
    for (const dx of [-1.4,1.4]) k.tube([x+dx,1.35,z+1.2], .038, 2.7, steel, k.root, 8)
    k.box([x,2.48,z + .12], [2.6,.06,.12], amber)
  }
}


function reliefEntrance(assets: CityAssets) { return cityReliefMaterial(assets) }
