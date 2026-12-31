import * as THREE from "three";

export interface RiggedTShirtResult {
  skinnedMesh: THREE.SkinnedMesh;
  originalMaterial: THREE.Material | THREE.Material[];
  dispose: () => void;
}

/** Attach the Blender-authored garment to the live character skeleton. */
export function buildRiggedTShirt(
  femaleScene: THREE.Object3D,
  shirtScene: THREE.Object3D
): RiggedTShirtResult | null {
  let owner: THREE.SkinnedMesh | undefined;
  let source: THREE.SkinnedMesh | undefined;
  femaleScene.traverse((object) => {
    if (!(object instanceof THREE.SkinnedMesh)) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    if (materials.some((m) => m.name.toLowerCase().includes("female_t_shirt"))) owner = object;
  });
  shirtScene.traverse((object) => {
    if (object instanceof THREE.SkinnedMesh && object.name === "FittedTShirt") source = object;
  });
  if (!owner?.parent || !source) return null;

  const target = owner;
  const garment = source;
  const remap = garment.skeleton.bones.map((bone) =>
    target.skeleton.bones.findIndex((candidate) => candidate.name === bone.name ||
      (bone.name === "_rootJoint" && candidate.name === "_rootJoint_1"))
  );
  if (remap.some((index) => index < 0)) {
    console.error("Fitted garment has incompatible character bones");
    return null;
  }
  const geometry = garment.geometry.clone();
  const indices = geometry.getAttribute("skinIndex");
  for (let i = 0; i < indices.count; i++) {
    indices.setXYZW(i, remap[indices.getX(i)], remap[indices.getY(i)],
      remap[indices.getZ(i)], remap[indices.getW(i)]);
  }
  indices.needsUpdate = true;
  const originalMaterial = Array.isArray(garment.material)
    ? garment.material.map((material) => material.clone()) : garment.material.clone();
  const skinnedMesh = new THREE.SkinnedMesh(geometry, originalMaterial);
  skinnedMesh.name = "RiggedCustomTShirt";
  skinnedMesh.frustumCulled = false;
  target.parent!.add(skinnedMesh);
  skinnedMesh.bind(target.skeleton, target.bindMatrix);
  return {
    skinnedMesh,
    originalMaterial,
    dispose: () => {
      skinnedMesh.removeFromParent();
      geometry.dispose();
      (Array.isArray(originalMaterial) ? originalMaterial : [originalMaterial])
        .forEach((material) => material.dispose());
    },
  };
}
