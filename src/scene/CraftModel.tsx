import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { DoubleSide, LatheGeometry, MeshStandardMaterial, Vector2, Vector3, type Group, type MeshStandardMaterialParameters } from 'three'
import type { Spacecraft } from '../data/spacecraft'
import { isTrueScale } from '../lib/scale'

/** A bowl that opens towards +z, 1 wide from its middle to its edge. */
const BOWL = new LatheGeometry(
  Array.from({ length: 9 }, (_, i) => new Vector2(i / 8, (i / 8) ** 2 * 0.35)),
  32,
).rotateX(Math.PI / 2)

const LOOKS = {
  white: { color: '#e9e7e1', roughness: 0.7, side: DoubleSide },
  gold: { color: '#c79a4b', roughness: 0.45, metalness: 0.35 },
  panel: { color: '#3c5fa8', roughness: 0.4, side: DoubleSide },
  dark: { color: '#6d737b', roughness: 0.8 },
} satisfies Record<string, MeshStandardMaterialParameters>

type Materials = Record<keyof typeof LOOKS, MeshStandardMaterial>

/**
 * At true scale a spacecraft is a few metres wide, with a planet thousands of km behind it. One
 * range of depth cannot hold both. So close up, this gives the craft a small range of its own, in
 * front of everything else. `ownNear` is where that begins, or 0 for the ordinary depth.
 */
function createMaterials(ownNear: { value: number }): Materials {
  const create = (look: MeshStandardMaterialParameters) => {
    const material = new MeshStandardMaterial(look)
    material.onBeforeCompile = (shader) => {
      shader.uniforms.ownNear = ownNear
      shader.vertexShader = `uniform float ownNear;\n${shader.vertexShader}`.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        if (ownNear > 0.0) gl_Position.z = -0.9 * gl_Position.w - 0.1 * ownNear;`,
      )
    }
    return material
  }
  return {
    white: create(LOOKS.white),
    gold: create(LOOKS.gold),
    panel: create(LOOKS.panel),
    dark: create(LOOKS.dark),
  }
}

interface PartProps {
  material: MeshStandardMaterial
  at?: [number, number, number]
  turn?: [number, number, number]
}

const Box = ({ material, at, turn, size }: PartProps & { size: [number, number, number] }) => (
  <mesh material={material} position={at} rotation={turn} frustumCulled={false}>
    <boxGeometry args={size} />
  </mesh>
)
const Bowl = ({ material, at, size }: PartProps & { size: number }) => (
  <mesh geometry={BOWL} material={material} position={at} scale={size} frustumCulled={false} />
)
/** A drum or cone that stands along z. */
const Drum = ({ material, at, front, back, length, sides = 24 }: PartProps & { front: number; back: number; length: number; sides?: number }) => (
  <mesh material={material} position={at} rotation={[Math.PI / 2, 0, 0]} frustumCulled={false}>
    <cylinderGeometry args={[front, back, length, sides]} />
  </mesh>
)

/** Simple shapes with the main parts of each craft. +z is the side that looks at the Sun. */
function Parts({ look, m }: { look: Spacecraft['look']; m: Materials }) {
  switch (look) {
    case 'voyager':
      return (
        <>
          <Bowl material={m.white} at={[0, 0, 0.06]} size={0.3} />
          <Drum material={m.gold} front={0.14} back={0.14} length={0.1} sides={10} />
          <Box material={m.dark} at={[0.5, 0, -0.02]} size={[0.8, 0.018, 0.018]} />
          <Box material={m.dark} at={[-0.28, -0.1, -0.02]} turn={[0, 0, 0.35]} size={[0.3, 0.03, 0.03]} />
          <Drum material={m.dark} at={[-0.42, -0.15, -0.02]} front={0.045} back={0.045} length={0.2} />
          <Box material={m.gold} at={[0.05, 0.26, -0.02]} size={[0.025, 0.3, 0.025]} />
          <Box material={m.gold} at={[0.05, 0.42, 0]} size={[0.09, 0.07, 0.1]} />
        </>
      )
    case 'dish':
      return (
        <>
          <Bowl material={m.white} at={[0, 0, 0.35]} size={0.6} />
          <Drum material={m.gold} at={[0, 0, 0.05]} front={0.25} back={0.32} length={0.6} sides={12} />
          <Drum material={m.dark} at={[0, 0, -0.45]} front={0.22} back={0.3} length={0.4} sides={12} />
          <Box material={m.dark} at={[0.55, 0, -0.1]} size={[0.6, 0.09, 0.09]} />
          <Box material={m.gold} at={[-0.34, 0, 0]} size={[0.2, 0.26, 0.3]} />
        </>
      )
    case 'juno':
      return (
        <>
          <Drum material={m.gold} front={0.16} back={0.16} length={0.2} sides={6} />
          <Bowl material={m.white} at={[0, 0, 0.1]} size={0.13} />
          {[0, 1, 2].map((i) => (
            <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 3 + Math.PI / 2]}>
              <Box material={m.panel} at={[0.57, 0, 0]} size={[0.8, 0.26, 0.012]} />
              <Box material={m.dark} at={[0.57, 0, -0.01]} size={[0.82, 0.02, 0.02]} />
            </group>
          ))}
        </>
      )
    case 'parker':
      return (
        <>
          <Drum material={m.white} at={[0, 0, 0.6]} front={0.72} back={0.72} length={0.09} sides={8} />
          <Drum material={m.dark} at={[0, 0, 0.3]} front={0.5} back={0.24} length={0.5} sides={6} />
          <Drum material={m.gold} at={[0, 0, -0.3]} front={0.26} back={0.26} length={0.75} sides={6} />
          <Box material={m.panel} at={[0.5, 0, -0.1]} turn={[0, 0.9, 0]} size={[0.5, 0.3, 0.02]} />
          <Box material={m.panel} at={[-0.5, 0, -0.1]} turn={[0, -0.9, 0]} size={[0.5, 0.3, 0.02]} />
        </>
      )
    case 'wings':
      return (
        <>
          <Box material={m.gold} size={[0.2, 0.26, 0.26]} />
          <Bowl material={m.white} at={[0, 0, 0.14]} size={0.13} />
          {[1, -1].map((side) => (
            <group key={side}>
              <Box material={m.dark} at={[side * 0.15, 0, 0]} size={[0.12, 0.02, 0.02]} />
              {[0, 1, 2].map((i) => (
                <Box key={i} material={m.panel} at={[side * (0.33 + i * 0.265), 0, 0]} size={[0.25, 0.3, 0.012]} />
              ))}
            </group>
          ))}
        </>
      )
  }
}

const place = new Vector3()

/** The craft itself, turned so that its dish, shield or solar panels look at the Sun. */
export function CraftModel({ look, radius }: { look: Spacecraft['look']; radius: number }) {
  const group = useRef<Group>(null)
  const [ownNear] = useMemo(() => [{ value: 0 }], [])
  const materials = useMemo(() => createMaterials(ownNear), [ownNear])

  useFrame(({ camera }) => {
    if (!group.current) return
    group.current.lookAt(0, 0, 0)
    if (!isTrueScale()) return
    const distance = group.current.getWorldPosition(place).distanceTo(camera.position)
    ownNear.value = distance < camera.near * 3 ? distance * 0.1 : 0
  })

  return (
    <group ref={group} scale={radius}>
      <Parts look={look} m={materials} />
    </group>
  )
}
