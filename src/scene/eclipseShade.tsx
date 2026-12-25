import { useFrame } from '@react-three/fiber'
import { Color, Vector3, type WebGLProgramParametersWithUniforms } from 'three'
import { clock } from '../lib/clock'
import { EARTH_RADIUS_KM, MOON_RADIUS_KM, SHADOW_RADIUS_KM, SUN_RADIUS_KM, skyAt } from '../lib/eclipses'
import { useOrbital } from '../store'
import { FRAME_ORDER } from './frameOrder'

// Ordinary shadows in Three.js follow the picture, where the Moon is far too close and too big
// for its distance. So this asks a different question for each pixel of the Earth: standing at
// that place, with everything at its real size and distance, how much of the Sun does the Moon
// cover? The sunlight there is dimmed by that much. The Moon does the same with the Earth.

/** Above this speed an eclipse is over within a frame or two, and would only flash. */
const FASTEST_DAYS_PER_SECOND = 1

/** Runs on the graphics card, once for each pixel. `coveredPart` in lib/eclipses.ts is the same. */
const COVERED_PART = /* glsl */ `
  uniform bool shadeOn;
  uniform vec3 shadeSun;
  uniform vec3 shadeBlocker;
  uniform float shadeSunRadius;
  uniform float shadeBlockerRadius;
  uniform vec3 shadeLight;
  varying vec3 vShadePlace;

  float coveredPart(vec3 place) {
    vec3 toSun = shadeSun - place;
    vec3 toBlocker = shadeBlocker - place;
    if (dot(toSun, toBlocker) < 0.0) return 0.0;
    float size = asin(shadeSunRadius / length(toSun));
    float other = asin(shadeBlockerRadius / length(toBlocker));
    float apart = asin(min(1.0, length(cross(normalize(toSun), normalize(toBlocker)))));
    if (apart >= size + other) return 0.0;
    if (apart <= abs(size - other)) return min(1.0, other * other / (size * size));
    float a = acos((apart * apart + size * size - other * other) / (2.0 * apart * size));
    float b = acos((apart * apart + other * other - size * size) / (2.0 * apart * other));
    float lens = size * size * (a - sin(2.0 * a) / 2.0) + other * other * (b - sin(2.0 * b) / 2.0);
    return lens / (PI * size * size);
  }
`

/** Adds the dimming to a standard material. Lengths are in Earth radii, to suit the card. */
function createShade(ballRadiusKm: number, blockerRadiusKm: number, light: Color) {
  const uniforms = {
    shadeOn: { value: false },
    shadeSun: { value: new Vector3() },
    shadeBlocker: { value: new Vector3() },
    shadeSunRadius: { value: SUN_RADIUS_KM / EARTH_RADIUS_KM },
    shadeBlockerRadius: { value: blockerRadiusKm / EARTH_RADIUS_KM },
    /** The light that is left where the Sun is fully covered. */
    shadeLight: { value: light },
  }
  const ballRadius = (ballRadiusKm / EARTH_RADIUS_KM).toFixed(6)
  return {
    uniforms,
    onBeforeCompile(shader: WebGLProgramParametersWithUniforms) {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vShadePlace;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvShadePlace = mat3(modelMatrix) * position;',
        )
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${COVERED_PART}`)
        .replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          if (shadeOn) {
            float covered = coveredPart(normalize(vShadePlace) * ${ballRadius});
            reflectedLight.directDiffuse *= mix(vec3(1.0), shadeLight, covered);
          }`,
        )
    },
    // Three.js shares programs between materials that look alike. This keeps the two apart.
    customProgramCacheKey: () => `eclipse-${ballRadius}`,
  }
}

const earth = createShade(EARTH_RADIUS_KM, MOON_RADIUS_KM, new Color(0, 0, 0))
// The Earth's air bends some red light into its shadow. In reality it is thousands of times
// dimmer than full moonlight. It is brighter here so that it can be seen beside the lit part.
const moon = createShade(MOON_RADIUS_KM, SHADOW_RADIUS_KM, new Color(0.3, 0.07, 0.03))

/** Filled again in each frame. */
const sky = { sun: new Vector3(), moon: new Vector3() }

/** Properties for the two materials. */
export const earthShade = {
  onBeforeCompile: earth.onBeforeCompile,
  customProgramCacheKey: earth.customProgramCacheKey,
}
export const moonShade = {
  onBeforeCompile: moon.onBeforeCompile,
  customProgramCacheKey: moon.customProgramCacheKey,
}

/** Draws nothing. It tells both materials where the real Sun, Earth and Moon are now. */
export function EclipseShade() {
  useFrame(() => {
    const { playing, daysPerSecond } = useOrbital.getState()
    const on = !playing || daysPerSecond <= FASTEST_DAYS_PER_SECOND
    earth.uniforms.shadeOn.value = on
    moon.uniforms.shadeOn.value = on
    if (!on) return

    skyAt(clock.days, sky)
    const scale = 1 / EARTH_RADIUS_KM
    earth.uniforms.shadeSun.value.copy(sky.sun).multiplyScalar(scale)
    earth.uniforms.shadeBlocker.value.copy(sky.moon).multiplyScalar(scale)
    moon.uniforms.shadeSun.value.copy(sky.sun).sub(sky.moon).multiplyScalar(scale)
    moon.uniforms.shadeBlocker.value.copy(sky.moon).multiplyScalar(-scale)
  }, FRAME_ORDER.bodies)

  return null
}
