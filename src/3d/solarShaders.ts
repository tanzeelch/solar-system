import * as THREE from 'three';

/**
 * Creates a soft radial glow sprite texture on an offscreen canvas (zero external images needed).
 */
export function createRadialGlowTexture(
  innerColor: string,
  midColor: string,
  outerColor = 'rgba(0,0,0,0)',
  size = 256
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size * 0.5;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, innerColor);
    grad.addColorStop(0.32, midColor);
    grad.addColorStop(1.0, outerColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Atmospheric Fresnel scattering rim shader for planets and haze-wrapped moons (e.g., Titan).
 * Includes subtle warm twilight scattering right along the sunlit terminator.
 */
export function createAtmosphereMaterial(
  colorHex: string,
  intensity = 0.72,
  power = 3.4,
  terminatorTintHex?: string
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uTerminatorColor: { value: new THREE.Color(terminatorTintHex ?? '#ff9e66') },
      uIntensity: { value: intensity },
      uPower: { value: power },
      uSunPosition: { value: new THREE.Vector3(0, 0, 0) },
    },
    vertexShader: `
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform vec3 uTerminatorColor;
      uniform float uIntensity;
      uniform float uPower;
      uniform vec3 uSunPosition;
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      void main() {
        vec3 nVec = length(vNormalWorld) > 0.0001 ? normalize(vNormalWorld) : vec3(0.0, 1.0, 0.0);
        vec3 vDelta = cameraPosition - vWorldPos;
        vec3 viewDir = length(vDelta) > 0.0001 ? normalize(vDelta) : vec3(0.0, 0.0, 1.0);
        vec3 sDelta = uSunPosition - vWorldPos;
        vec3 sunDir = length(sDelta) > 0.0001 ? normalize(sDelta) : vec3(1.0, 0.0, 0.0);

        float ndotv = clamp(dot(nVec, viewDir), 0.0, 1.0);
        float base = clamp(1.0 - ndotv, 0.0005, 1.0);
        float rim = pow(base, uPower);
        float sunDot = dot(nVec, sunDir);
        float daySide = smoothstep(-0.38, 0.55, sunDot);
        float tTerm = sunDot * 4.2;
        float terminatorBand = exp(-(tTerm * tTerm)) * 0.32;
        vec3 col = mix(uColor, uTerminatorColor, terminatorBand);
        float alpha = clamp(rim * uIntensity * (0.24 + 0.76 * daySide), 0.0, 0.92);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

/**
 * Additive Earth city-lights shader that fades in only on the night hemisphere facing away from the Sun.
 */
export function createEarthNightLightsMaterial(
  nightMap: THREE.Texture
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uNightMap: { value: nightMap },
      uSunPosition: { value: new THREE.Vector3(0, 0, 0) },
      uIntensity: { value: 0.95 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D uNightMap;
      uniform vec3 uSunPosition;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      void main() {
        vec3 nVec = length(vNormalWorld) > 0.0001 ? normalize(vNormalWorld) : vec3(0.0, 1.0, 0.0);
        vec3 sDelta = uSunPosition - vWorldPos;
        vec3 sunDir = length(sDelta) > 0.0001 ? normalize(sDelta) : vec3(1.0, 0.0, 0.0);
        float nightFactor = 1.0 - smoothstep(-0.28, 0.16, dot(nVec, sunDir));
        vec3 lights = texture2D(uNightMap, vUv).rgb;
        float lum = max(lights.r, max(lights.g, lights.b));
        gl_FragColor = vec4(lights * uIntensity * nightFactor, clamp(lum * nightFactor, 0.0, 1.0));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

/**
 * Animated solar corona / plasma turbulence shell overlaid subtly on the Sun.
 */
export function createSolarCoronaMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorInner: { value: new THREE.Color('#ffd36b') },
      uColorOuter: { value: new THREE.Color('#ff5e1a') },
    },
    vertexShader: `
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorInner;
      uniform vec3 uColorOuter;
      varying vec3 vNormalWorld;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;

      float wave(vec3 p) {
        return sin(p.x * 4.5 + uTime * 0.9) * cos(p.y * 4.5 - uTime * 0.7) * sin(p.z * 4.5 + uTime * 0.5);
      }

      void main() {
        vec3 nVec = length(vNormalWorld) > 0.0001 ? normalize(vNormalWorld) : vec3(0.0, 1.0, 0.0);
        vec3 vDelta = cameraPosition - vWorldPos;
        vec3 viewDir = length(vDelta) > 0.0001 ? normalize(vDelta) : vec3(0.0, 0.0, 1.0);
        float base = clamp(1.0 - abs(dot(nVec, viewDir)), 0.0005, 1.0);
        float fresnel = pow(base, 2.2);
        vec3 lNorm = length(vLocalPos) > 0.0001 ? normalize(vLocalPos) : vec3(0.0, 1.0, 0.0);
        float shimmer = 0.78 + 0.22 * wave(lNorm * 2.2);
        vec3 col = mix(uColorInner, uColorOuter, fresnel);
        gl_FragColor = vec4(col * shimmer, clamp(fresnel * 0.52, 0.0, 0.9));
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

/**
 * Generates a subtle procedural cloud-layer CanvasTexture for Earth's rotating outer cloud sphere.
 */
export function createEarthCloudTexture(width = 512, height = 256): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(width, height);
    const data = img.data;
    for (let y = 0; y < height; y++) {
      const v = y / height;
      const theta = v * Math.PI;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      for (let x = 0; x < width; x++) {
        const u = x / width;
        const phi = u * Math.PI * 2;
        const sx = sinT * Math.cos(phi);
        const sy = sinT * Math.sin(phi);
        const sz = cosT;
        const n =
          Math.sin(sx * 5.2 + sz * 3.1) * Math.cos(sy * 4.8 - sx * 2.3) +
          0.5 * Math.sin(sy * 11.4 + sz * 8.2) +
          0.25 * Math.cos(sx * 19.0 - sy * 16.0);
        const cloud = Math.max(0, Math.min(1, (n - 0.18) * 1.15));
        const idx = (y * width + x) * 4;
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = Math.round(cloud * 115);
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
