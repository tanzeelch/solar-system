import * as THREE from 'three';

export interface StudioLightingRig {
  environmentTexture: THREE.Texture;
  pmremRenderTarget: THREE.WebGLRenderTarget;
  ambientLight: THREE.AmbientLight;
  setIntensity: (multiplier: number) => void;
  dispose: () => void;
}

/**
 * Builds an offscreen photo-studio room and bakes it into a PMREM environment
 * texture (one off-axis softbox, two tall strip lights, dark architectural room).
 * Keeps direct punctual lights out of the glass path so reflections never show
 * artificial hot spots.
 */
export function createStudioLighting(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): StudioLightingRig {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const studio = new THREE.Scene();
  studio.background = new THREE.Color('#050507');

  const panelGeometries: THREE.PlaneGeometry[] = [];
  const panelMaterials: THREE.MeshBasicMaterial[] = [];

  const addPanel = (
    width: number,
    height: number,
    intensity: number,
    colorHex: string,
    position: [number, number, number],
    lookAtOrigin = true
  ) => {
    const geo = new THREE.PlaneGeometry(width, height);
    const col = new THREE.Color(colorHex).multiplyScalar(intensity);
    const mat = new THREE.MeshBasicMaterial({
      color: col,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(position[0], position[1], position[2]);
    if (lookAtOrigin) {
      mesh.lookAt(0, 0, 0);
    }
    studio.add(mesh);
    panelGeometries.push(geo);
    panelMaterials.push(mat);
  };

  // 1. Off-axis key softbox (warm ivory architectural light)
  addPanel(22, 14, 3.2, '#fff5e4', [-22, 20, 20]);

  // 2. Two vertical strip edge-line lights (crisp metallic rim highlights)
  addPanel(2.4, 34, 6.8, '#f4efe6', [30, 4, 12]);
  addPanel(2.0, 32, 5.2, '#dce6f2', [-28, -2, -16]);

  // Subtle dark-room bounce & restrained crimson accent bounce behind
  addPanel(28, 6, 0.7, '#d92b1e', [0, -24, -14]);
  addPanel(16, 10, 1.1, '#262830', [10, 24, -22]);

  const pmremTarget = pmrem.fromScene(studio, 0.04);
  scene.environment = pmremTarget.texture;
  scene.environmentIntensity = 1.42;

  // Balanced studio fill so editorial card graphics read clearly alongside metallic bevels
  const ambientLight = new THREE.AmbientLight('#f4efe6', 0.32);
  scene.add(ambientLight);

  // Clean up offscreen studio geometries immediately after PMREM bake
  for (const geo of panelGeometries) geo.dispose();
  for (const mat of panelMaterials) mat.dispose();
  pmrem.dispose();

  return {
    environmentTexture: pmremTarget.texture,
    pmremRenderTarget: pmremTarget,
    ambientLight,
    setIntensity: (multiplier: number) => {
      scene.environmentIntensity = THREE.MathUtils.clamp(multiplier * 1.42, 0.18, 1.55);
      ambientLight.intensity = 0.32 * multiplier;
    },
    dispose: () => {
      scene.environment = null;
      scene.remove(ambientLight);
      pmremTarget.dispose();
    },
  };
}
