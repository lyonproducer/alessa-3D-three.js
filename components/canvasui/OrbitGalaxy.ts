import * as THREE from 'three';

const vertexShader = `
  uniform float uTime, uAspect, uDpr, uHover;
  uniform vec2 uPointer;
  varying vec3 vColor;
  varying float vLight;

  void main() {
    float radius = position.x;
    float angle = position.y + uTime * 0.13 / sqrt(radius + 0.09);
    float phase = 3.0 * (angle - 4.35 * radius);
    float arm = 0.5 + 0.5 * cos(phase);
    float lane = 0.5 + 0.5 * cos(phase + 1.3);
    float core = exp(-radius * 13.0);
    float seed = fract(position.y * 27.73);
    float sparkle = pow(seed, 7.0);
    vec4 view = modelViewMatrix * vec4(
      radius * vec2(cos(angle), sin(angle)),
      position.z * (0.045 + 0.1 * core), 1.0);
    vec4 clip = projectionMatrix * view;
    vec2 offset = clip.xy / clip.w - uPointer;
    vec2 screen = offset * vec2(uAspect, 1.0);
    float dist = length(screen);
    float wake = exp(-dist * dist * 33.0) * uHover;
    clip.xy += offset * wake * 0.28 * clip.w;

    float spiral = pow(arm, 5.0) * (0.63 + 0.37 * lane);
    float edge = 1.0 - smoothstep(0.73, 1.06, radius);
    float twinkle = 0.84 + 0.16 * cos(uTime * 2.8 + position.y * 25.0);
    vLight = (0.042 + 1.12 * spiral + 1.15 * core) * edge * twinkle
      * (0.7 + 0.3 * smoothstep(3.8, 6.0, view.z + 8.0));
    vLight *= 1.0 + wake * 0.65;
    vColor = mix(vec3(0.61, 0.43, 1.0), vec3(1.0, 0.78, 0.95),
      clamp(core * 1.6 + (1.0 - radius) * 0.44, 0.0, 1.0));
    gl_PointSize = uDpr * (1.65 + sparkle * 3.0 + core * 2.1)
      * clamp(4.5 / -view.z, 0.65, 1.65);
    gl_Position = clip;
  }
`;

const fragmentShader = `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vLight;

  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float radius = dot(p, p);
    float light = (0.68 * exp(-23.0 * radius) + 0.32 * exp(-7.0 * radius))
      * (1.0 - smoothstep(0.14, 0.25, radius));
    gl_FragColor = vec4(vColor, light * vLight * uOpacity);
  }
`;

export function createOrbitGalaxy(parent: THREE.Group) {
  const stars = new Float32Array(36000 * 3);
  for (let i = 0; i < stars.length; i += 3) {
    stars[i] = Math.pow(Math.random(), 0.66);
    stars[i + 1] = Math.random() * Math.PI * 2;
    stars[i + 2] = Math.random() + Math.random() - 1;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(stars, 3));
  const uniforms = {
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uDpr: { value: 1 },
    uOpacity: { value: 0 },
    uHover: { value: 0 },
    uPointer: { value: new THREE.Vector2() },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  });
  const disc = new THREE.Points(geometry, material);
  disc.rotation.set(-0.94, 0, -0.18, 'ZXY');
  disc.position.set(0, -0.22, -0.27);
  disc.frustumCulled = false;
  disc.renderOrder = -1;
  disc.visible = false;
  parent.add(disc);

  return {
    resize(aspect: number, dpr: number) {
      uniforms.uAspect.value = aspect;
      uniforms.uDpr.value = dpr;
      disc.scale.setScalar(Math.min(3.05, aspect * 1.9));
    },
    update(
      opacity: number,
      seconds: number,
      pointer: THREE.Vector2,
      hover: number,
    ) {
      disc.visible = opacity > 0.002;
      uniforms.uOpacity.value = opacity;
      uniforms.uTime.value += seconds;
      uniforms.uPointer.value.copy(pointer);
      uniforms.uHover.value = hover;
    },
    dispose() {
      parent.remove(disc);
      geometry.dispose();
      material.dispose();
    },
  };
}
