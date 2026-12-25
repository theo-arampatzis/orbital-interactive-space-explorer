import { useMemo } from 'react'
import { AdditiveBlending, Color } from 'three'

/** How far the glow reaches, in radii of the planet. Real air would be thinner than a pixel. */
const REACH = 1.07

const vertexShader = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vCentre;
  void main() {
    // Measured from the camera. From the Sun, the numbers at true scale would be too long for
    // the graphics card, and the glow would flicker.
    vec4 place = modelViewMatrix * vec4(position, 1.0);
    vPlace = place.xyz;
    vCentre = modelViewMatrix[3].xyz;
    gl_Position = projectionMatrix * place;
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 color;
  uniform float strength;
  varying vec3 vPlace;
  varying vec3 vCentre;
  void main() {
    // The point where the line of sight passes nearest to the middle of the planet.
    vec3 sight = normalize(vPlace);
    vec3 nearest = sight * dot(vCentre, sight) - vCentre;
    // How far out that is. 1 is the outer end of the glow, and the ground ends a bit before.
    float away = length(nearest) / length(vPlace - vCentre);
    float ground = 1.0 / ${REACH.toFixed(3)};
    float glow = away < ground
      ? pow(away / ground, 7.0) * 0.55
      : pow((1.0 - away) / (1.0 - ground), 2.0) * 0.55;
    // Where the Sun is, seen from the camera. Air on the night side does not shine.
    vec3 sun = viewMatrix[3].xyz;
    float day = smoothstep(-0.35, 0.6, dot(normalize(nearest), normalize(sun - vCentre)));
    gl_FragColor = vec4(color, glow * day * strength);
    #include <colorspace_fragment>
  }
`

/** A thin glow along the sunlit edge, the way air shows from space. */
export function Atmosphere({ radius, color, strength }: { radius: number; color: string; strength: number }) {
  const uniforms = useMemo(
    () => ({ color: { value: new Color(color) }, strength: { value: strength } }),
    [color, strength],
  )
  return (
    <mesh scale={radius * REACH} raycast={() => null}>
      <sphereGeometry args={[1, 64, 32]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        blending={AdditiveBlending}
        transparent
        depthWrite={false}
      />
    </mesh>
  )
}
