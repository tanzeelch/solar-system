import * as THREE from 'three';
import type { ScenePose } from '@/lib/animation';

export interface CameraController {
  update: (
    pose: ScenePose,
    pointerX: number,
    pointerY: number,
    scrollVelocity: number,
    dt: number,
    aspect: number,
    reducedMotion: boolean
  ) => boolean;
}

/**
 * Critically-damped camera rig with helical dive trajectory, velocity-reactive
 * FOV breathing, banking roll, and responsive cursor parallax.
 */
export function createCameraController(
  camera: THREE.PerspectiveCamera,
  scene: THREE.Scene
): CameraController {
  const current = {
    x: 0,
    y: 63.0,
    z: 3.0,
    lookAtX: 0,
    lookAtY: 0.4,
    lookAtZ: 0.0,
    fov: 54,
    rollRad: 0,
    px: 0,
    py: 0,
    velFov: 0,
  };

  const lookTarget = new THREE.Vector3();

  const update = (
    pose: ScenePose,
    pointerX: number,
    pointerY: number,
    scrollVelocity: number,
    dt: number,
    aspect: number,
    reducedMotion: boolean
  ): boolean => {
    const smooth = reducedMotion ? 1 : 1 - Math.exp(-7.5 * Math.min(dt, 0.05));

    current.x += (pose.camera.x - current.x) * smooth;
    current.y += (pose.camera.y - current.y) * smooth;
    current.z += (pose.camera.z - current.z) * smooth;
    current.lookAtX += (pose.camera.lookAtX - current.lookAtX) * smooth;
    current.lookAtY += (pose.camera.lookAtY - current.lookAtY) * smooth;
    current.lookAtZ += (pose.camera.lookAtZ - current.lookAtZ) * smooth;
    current.fov += (pose.camera.fov - current.fov) * smooth;
    current.rollRad += (pose.camera.rollRad - current.rollRad) * smooth;
    current.px += (pointerX - current.px) * smooth;
    current.py += (pointerY - current.py) * smooth;

    const targetVelFov = reducedMotion
      ? 0
      : Math.min(6.5, Math.abs(scrollVelocity) * 16.0);
    current.velFov += (targetVelFov - current.velFov) * smooth;

    const portraitBoost = aspect < 1 ? (1 - aspect) * 20 : 0;
    const targetFov = current.fov + current.velFov + portraitBoost;
    if (Math.abs(camera.fov - targetFov) > 0.04) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }

    const parallaxAmp = (1 - pose.landingReveal) * (reducedMotion ? 0 : 1);
    const camX = current.x + current.px * 1.45 * parallaxAmp;
    const camY = current.y - current.py * 1.0 * parallaxAmp;

    camera.position.set(camX, camY, current.z);
    lookTarget.set(
      current.lookAtX + current.px * 1.15 * parallaxAmp,
      current.lookAtY - current.py * 0.75 * parallaxAmp,
      current.lookAtZ
    );
    camera.lookAt(lookTarget);
    camera.rotateZ(current.rollRad);

    if (!reducedMotion) {
      scene.environmentRotation.set(current.py * 0.45, -current.px * 0.8, 0);
    } else {
      scene.environmentRotation.set(0, 0, 0);
    }

    const delta =
      Math.abs(pose.camera.x - current.x) +
      Math.abs(pose.camera.y - current.y) +
      Math.abs(pose.camera.z - current.z) +
      Math.abs(pose.camera.lookAtY - current.lookAtY) +
      Math.abs(current.velFov) +
      Math.abs(pointerX - current.px) +
      Math.abs(pointerY - current.py);

    return delta > 0.002;
  };

  return { update };
}
