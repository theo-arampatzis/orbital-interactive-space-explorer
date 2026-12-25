import { useTexture } from '@react-three/drei'
import { useMemo } from 'react'
import { AdditiveBlending, CanvasTexture, SRGBColorSpace } from 'three'
import { SUN } from '../data/bodies'
import { axisTilt } from '../lib/axis'
import { sceneRadius } from '../lib/scale'
import { SelectableBody } from './SelectableBody'
import { Spin } from './Spin'

/** A soft round gradient, drawn once in code so no image file is needed. */
function createGlowTexture(): CanvasTexture {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')!
  const half = size / 2
  const gradient = context.createRadialGradient(half, half, 0, half, half, half)
  gradient.addColorStop(0, 'rgba(255, 190, 100, 0.9)')
  gradient.addColorStop(0.4, 'rgba(255, 150, 60, 0.4)')
  gradient.addColorStop(0.65, 'rgba(255, 120, 40, 0.09)')
  gradient.addColorStop(1, 'rgba(255, 110, 30, 0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

export function Sun() {
  const map = useTexture(SUN.texture)
  const glow = useMemo(createGlowTexture, [])
  const tilt = useMemo(() => axisTilt(SUN.axis), [])
  const radius = sceneRadius(SUN.diameterKm)

  return (
    <>
      {/* The light the planets are lit by. decay 0 keeps the far ones visible. */}
      <pointLight intensity={3.4} decay={0} />
      <SelectableBody id="sun" name={SUN.name} color={SUN.color} radius={radius}>
        {/* "Basic" material ignores lights: the Sun shines, nothing shines on it. */}
        <group quaternion={tilt}>
          <Spin axis={SUN.axis}>
            <mesh>
              <sphereGeometry args={[radius, 64, 32]} />
              <meshBasicMaterial map={map} />
            </mesh>
          </Spin>
        </group>
      </SelectableBody>
      {/* raycast is off so the glow never catches a click meant for a planet. */}
      <sprite scale={radius * 4.6} raycast={() => null}>
        <spriteMaterial map={glow} blending={AdditiveBlending} depthWrite={false} />
      </sprite>
    </>
  )
}
