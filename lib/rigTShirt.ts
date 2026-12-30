import * as THREE from "three";

export interface RiggedTShirtResult {
  skinnedMesh: THREE.SkinnedMesh;
  originalMaterial: THREE.Material | THREE.Material[];
  dispose: () => void;
}

interface RefVertex {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  joints: [number, number, number, number];
  weights: [number, number, number, number];
  isBodySkin: boolean;
  isArmSkin: boolean;
}

const VOXEL_SIZE = 6.0; // cm (in female3d raw bind-pose space)

function voxelKey(ix: number, iy: number, iz: number): string {
  return `${ix},${iy},${iz}`;
}

function findSkinnedMeshByMaterial(
  root: THREE.Object3D,
  keyword: string
): THREE.SkinnedMesh | null {
  let found: THREE.SkinnedMesh | null = null;
  const lower = keyword.toLowerCase();
  root.traverse((obj) => {
    if (found) return;
    if (obj instanceof THREE.SkinnedMesh) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      if (mats.some((m) => (m?.name || "").toLowerCase().includes(lower))) {
        found = obj;
      }
    }
  });
  return found;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Automatically fits and skins the static `public/models/tshirt/scene.gltf` mesh
 * onto `female3d`'s actual Skeleton (`skin 1`, 102 bones) purely in runtime code.
 * Neither `.gltf`/`.bin` file on disk is modified.
 */
export function buildRiggedTShirt(
  femaleScene: THREE.Object3D,
  shirtScene: THREE.Object3D
): RiggedTShirtResult | null {
  const builtInShirt = findSkinnedMeshByMaterial(femaleScene, "female_t_shirt");
  const bodyMesh = findSkinnedMeshByMaterial(femaleScene, "std_skin_body");
  const armMesh = findSkinnedMeshByMaterial(femaleScene, "std_skin_arm");

  const refSkeletonOwner = builtInShirt ?? bodyMesh ?? armMesh;
  if (!refSkeletonOwner || !refSkeletonOwner.parent) {
    console.warn("Unable to locate female3d SkinnedMesh skeleton for rigging");
    return null;
  }

  let sourceShirtMesh: THREE.Mesh | null = null;
  shirtScene.traverse((obj) => {
    if (!sourceShirtMesh && obj instanceof THREE.Mesh) {
      sourceShirtMesh = obj;
    }
  });
  if (!sourceShirtMesh) {
    console.warn("Unable to locate source T-shirt Mesh");
    return null;
  }
  const srcMesh = sourceShirtMesh as THREE.Mesh;

  // 1. Gather bind-pose reference vertices + skin weights from female3d meshes sharing skin 1
  const refVerts: RefVertex[] = [];
  const grid = new Map<string, number[]>();

  const collectRefs = (
    mesh: THREE.SkinnedMesh | null,
    isBodySkin: boolean,
    isArmSkin: boolean
  ) => {
    if (!mesh) return;
    const pos = mesh.geometry.getAttribute("position");
    const norm = mesh.geometry.getAttribute("normal");
    const skinIdx = mesh.geometry.getAttribute("skinIndex");
    const skinW = mesh.geometry.getAttribute("skinWeight");
    if (!pos || !skinIdx || !skinW) return;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      // Only index upper-body region (saves memory & speeds lookup)
      if (z < 92 || z > 158) continue;

      const idx = refVerts.length;
      refVerts.push({
        x,
        y,
        z,
        nx: norm ? norm.getX(i) : 0,
        ny: norm ? norm.getY(i) : 0,
        nz: norm ? norm.getZ(i) : 1,
        joints: [
          skinIdx.getX(i),
          skinIdx.getY(i),
          skinIdx.getZ(i),
          skinIdx.getW(i),
        ],
        weights: [
          skinW.getX(i),
          skinW.getY(i),
          skinW.getZ(i),
          skinW.getW(i),
        ],
        isBodySkin,
        isArmSkin,
      });

      const key = voxelKey(
        Math.floor(x / VOXEL_SIZE),
        Math.floor(y / VOXEL_SIZE),
        Math.floor(z / VOXEL_SIZE)
      );
      let bucket = grid.get(key);
      if (!bucket) {
        bucket = [];
        grid.set(key, bucket);
      }
      bucket.push(idx);
    }
  };

  // Prioritize Female_T_Shirt + Body + Arm skin weights
  collectRefs(builtInShirt, false, false);
  collectRefs(bodyMesh, true, false);
  collectRefs(armMesh, true, true);

  if (refVerts.length === 0) {
    console.warn("No reference skin vertices found on female3d");
    return null;
  }

  // 2. Clone tshirt geometry and map vertices into exact female3d raw bind-pose space (cm)
  //    In female3d raw bind-pose: X=left/right, Y=front/back (-Y is FRONT!), Z=up (0..176 cm)
  //    In tshirt local space:    X=left/right, Y=up, Z=front/back (+Z is FRONT!)
  const geo = srcMesh.geometry.clone();
  const posAttr = geo.getAttribute("position");
  const count = posAttr.count;

  const skinIndices = new Uint16Array(count * 4);
  const skinWeights = new Float32Array(count * 4);

  const SKIN_CLEARANCE_CM = 0.85;

  // Orthonormal frame for canonical right sleeve in raw tshirt space (shoulder -> cuff, -71.5° droop)
  const tShoulder = new THREE.Vector3(0.215, 0.235, -0.045);
  const tCuff = new THREE.Vector3(0.427, -0.38, 0.036);
  const tAxis = new THREE.Vector3().subVectors(tCuff, tShoulder);
  const tLen = tAxis.length();
  tAxis.normalize();
  const tFrontRef = new THREE.Vector3(0, 0, 1); // +Z is front in tshirt
  const tFb = tFrontRef
    .clone()
    .addScaledVector(tAxis, -tFrontRef.dot(tAxis))
    .normalize();
  const tUp = new THREE.Vector3().crossVectors(tAxis, tFb);

  // Orthonormal frame for canonical right arm in female3d raw bind-pose space (shoulder -> wrist, -29.0°)
  const fShoulder = new THREE.Vector3(18.6, 6.46, 140.3);
  const fWrist = new THREE.Vector3(55.1, 4.85, 120.1);
  const fAxis = new THREE.Vector3().subVectors(fWrist, fShoulder);
  const fLen = fAxis.length();
  fAxis.normalize();
  const fFrontRef = new THREE.Vector3(0, -1, 0); // -Y is front in female3d raw space
  const fFb = fFrontRef
    .clone()
    .addScaledVector(fAxis, -fFrontRef.dot(fAxis))
    .normalize();
  const fUp = new THREE.Vector3().crossVectors(fAxis, fFb);

  const queryNeighbors = (
    qx: number,
    qy: number,
    qz: number,
    preferArmOnly: boolean
  ) => {
    const ix = Math.floor(qx / VOXEL_SIZE);
    const iy = Math.floor(qy / VOXEL_SIZE);
    const iz = Math.floor(qz / VOXEL_SIZE);

    const best: Array<{ idx: number; distSq: number }> = [];
    const search = (armOnly: boolean) => {
      for (let radius = 1; radius <= 3; radius++) {
        best.length = 0;
        for (let dx = -radius; dx <= radius; dx++) {
          for (let dy = -radius; dy <= radius; dy++) {
            for (let dz = -radius; dz <= radius; dz++) {
              const bucket = grid.get(voxelKey(ix + dx, iy + dy, iz + dz));
              if (!bucket) continue;
              for (let b = 0; b < bucket.length; b++) {
                const rIdx = bucket[b];
                const rv = refVerts[rIdx];
                if (armOnly && !rv.isArmSkin) continue;
                const ddx = rv.x - qx;
                const ddy = rv.y - qy;
                const ddz = rv.z - qz;
                const distSq = ddx * ddx + ddy * ddy + ddz * ddz;
                if (best.length < 4) {
                  best.push({ idx: rIdx, distSq });
                  if (best.length === 4) {
                    best.sort((a, c) => a.distSq - c.distSq);
                  }
                } else if (distSq < best[3].distSq) {
                  best[3] = { idx: rIdx, distSq };
                  best.sort((a, c) => a.distSq - c.distSq);
                }
              }
            }
          }
        }
        if (best.length >= 4) break;
      }
    };

    if (preferArmOnly) {
      search(true);
      if (best.length > 0) return best;
    }
    search(false);
    return best;
  };

  for (let i = 0; i < count; i++) {
    const tx = posAttr.getX(i);
    const ty = posAttr.getY(i);
    const tz = posAttr.getZ(i);

    // Exact torso mapping verified against both scene.bin files (right-handed, det = +1)
    let fx = tx * 80.0;
    let fy = -tz * 82.0 - 0.2;
    let fz = ty * 57.5 + 124.4;

    // Separate hanging sleeves cleanly using the torso/sleeve gap measured in raw tshirt space
    const absX = Math.abs(tx);
    let sleeveBlend = 0;
    if (absX > 0.17) {
      const innerEdge = 0.18 + 0.055 * (1 - smoothstep(0.02, 0.22, ty));
      sleeveBlend = smoothstep(innerEdge, innerEdge + 0.035, absX);
    }

    if (sleeveBlend > 0) {
      const signX = tx >= 0 ? 1 : -1;
      const rx = absX - tShoulder.x;
      const ry = ty - tShoulder.y;
      const rz = tz - tShoulder.z;

      const along = rx * tAxis.x + ry * tAxis.y + rz * tAxis.z;
      const fb = rx * tFb.x + ry * tFb.y + rz * tFb.z;
      const up = rx * tUp.x + ry * tUp.y + rz * tUp.z;

      const alongF = along * (fLen / tLen);
      const tParam = Math.max(0, Math.min(1, along / tLen));
      const radialScale = 74.0 * (1 - 0.16 * tParam);

      const sfx =
        signX *
        (fShoulder.x +
          fAxis.x * alongF +
          fFb.x * fb * radialScale +
          fUp.x * up * radialScale);
      const sfy =
        fShoulder.y +
        fAxis.y * alongF +
        fFb.y * fb * radialScale +
        fUp.y * up * radialScale;
      const sfz =
        fShoulder.z +
        fAxis.z * alongF +
        fFb.z * fb * radialScale +
        fUp.z * up * radialScale;

      fx = fx + (sfx - fx) * sleeveBlend;
      fy = fy + (sfy - fy) * sleeveBlend;
      fz = fz + (sfz - fz) * sleeveBlend;
    }

    // Transfer bone weights from K=4 nearest reference vertices using inverse-distance weighting.
    // Sleeves strictly prefer arm skin weights so forearms never grab torso/spine bones.
    const neighbors = queryNeighbors(fx, fy, fz, sleeveBlend > 0.7 && absX > 0.23);
    if (neighbors.length > 0) {
      const boneAccum = new Map<number, number>();
      let closestSkin: RefVertex | null = null;
      let closestSkinDistSq = Infinity;

      for (let n = 0; n < neighbors.length; n++) {
        const { idx, distSq } = neighbors[n];
        const rv = refVerts[idx];
        const w = 1 / (distSq + 0.25);

        for (let k = 0; k < 4; k++) {
          const bw = rv.weights[k];
          if (bw <= 0) continue;
          const bj = rv.joints[k];
          boneAccum.set(bj, (boneAccum.get(bj) ?? 0) + bw * w);
        }

        if (rv.isBodySkin && distSq < closestSkinDistSq) {
          closestSkinDistSq = distSq;
          closestSkin = rv;
        }
      }

      // Shrink-wrap clearance: prevent skin from poking through chest, back, or arms
      if (closestSkin && closestSkinDistSq < 12.0) {
        const vx = fx - closestSkin.x;
        const vy = fy - closestSkin.y;
        const vz = fz - closestSkin.z;
        const dot =
          vx * closestSkin.nx + vy * closestSkin.ny + vz * closestSkin.nz;
        if (dot < SKIN_CLEARANCE_CM) {
          const push = SKIN_CLEARANCE_CM - dot;
          fx += closestSkin.nx * push;
          fy += closestSkin.ny * push;
          fz += closestSkin.nz * push;
        }
      }

      // Keep top 4 influencing bones and normalize weights to 1.0
      const top4 = Array.from(boneAccum.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4);

      const sumW = top4.reduce((acc, entry) => acc + entry[1], 0) || 1;
      for (let k = 0; k < 4; k++) {
        const entry = top4[k];
        skinIndices[i * 4 + k] = entry ? entry[0] : 0;
        skinWeights[i * 4 + k] = entry ? entry[1] / sumW : k === 0 ? 1 : 0;
      }
    } else {
      skinIndices[i * 4] = 0;
      skinWeights[i * 4] = 1;
    }

    posAttr.setXYZ(i, fx, fy, fz);
  }

  posAttr.needsUpdate = true;
  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(skinIndices, 4));
  geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(skinWeights, 4));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  // Preserve original T-shirt material (cloned with DoubleSide)
  const cloneMat = (mat: THREE.Material) => {
    const cloned = mat.clone();
    cloned.side = THREE.DoubleSide;
    return cloned;
  };
  const originalMaterial = Array.isArray(srcMesh.material)
    ? srcMesh.material.map(cloneMat)
    : cloneMat(srcMesh.material);

  const skinnedMesh = new THREE.SkinnedMesh(geo, originalMaterial);
  skinnedMesh.name = "RiggedCustomTShirt";
  skinnedMesh.frustumCulled = false;

  // Bind directly to female3d's exact 102-bone skeleton and bindMatrix inside the same parent!
  refSkeletonOwner.parent.add(skinnedMesh);
  skinnedMesh.bind(refSkeletonOwner.skeleton, refSkeletonOwner.bindMatrix);

  return {
    skinnedMesh,
    originalMaterial,
    dispose: () => {
      skinnedMesh.removeFromParent();
      geo.dispose();
      const mats = Array.isArray(originalMaterial)
        ? originalMaterial
        : [originalMaterial];
      mats.forEach((m) => m.dispose());
    },
  };
}
