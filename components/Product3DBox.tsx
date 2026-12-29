"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, OrbitControls } from "@react-three/drei";
import {
  GLTFLoader,
  type GLTF,
  type GLTFParser,
  type GLTFLoaderPlugin,
} from "three/examples/jsm/loaders/GLTFLoader.js";
import * as THREE from "three";

interface SpecGlossExtension {
  diffuseFactor?: [number, number, number, number];
  diffuseTexture?: { index: number; texCoord?: number };
  specularFactor?: [number, number, number];
  glossinessFactor?: number;
  specularGlossinessTexture?: { index: number; texCoord?: number };
}

function createSpecGlossPlugin(parser: GLTFParser): GLTFLoaderPlugin {
  return {
    name: "KHR_materials_pbrSpecularGlossiness",
    getMaterialType(materialIndex: number) {
      const materialDef = parser.json.materials?.[materialIndex];
      if (!materialDef?.extensions?.KHR_materials_pbrSpecularGlossiness) {
        return null;
      }
      return THREE.MeshStandardMaterial;
    },
    async extendMaterialParams(
      materialIndex: number,
      materialParams: Record<string, unknown>
    ) {
      const materialDef = parser.json.materials?.[materialIndex];
      const ext = materialDef?.extensions?.KHR_materials_pbrSpecularGlossiness as
        | SpecGlossExtension
        | undefined;
      if (!ext) return;

      const pending: Promise<unknown>[] = [];

      if (ext.diffuseFactor) {
        const [r, g, b, a] = ext.diffuseFactor;
        materialParams.color = new THREE.Color(r, g, b);
        if (a < 1) {
          materialParams.opacity = a;
        }
      }

      if (ext.diffuseTexture) {
        pending.push(
          parser.assignTexture(
            materialParams,
            "map",
            ext.diffuseTexture,
            THREE.SRGBColorSpace
          )
        );
      }

      const glossiness =
        typeof ext.glossinessFactor === "number" ? ext.glossinessFactor : 0.5;
      materialParams.roughness = THREE.MathUtils.clamp(1 - glossiness, 0.08, 1);

      if (ext.specularFactor) {
        const maxSpec = Math.max(...ext.specularFactor);
        materialParams.metalness = THREE.MathUtils.clamp(maxSpec * 0.25, 0, 0.3);
      } else {
        materialParams.metalness = 0.05;
      }

      if (ext.specularGlossinessTexture) {
        pending.push(
          parser.assignTexture(
            materialParams,
            "roughnessMap",
            ext.specularGlossinessTexture
          )
        );
      }

      await Promise.all(pending);
    },
  };
}

interface Product3DBoxProps {
  imageUrl: string;
  title: string;
  modelUrl?: string;
}

const DEFAULT_MODEL_URL = "/models/female3d/scene.gltf";
const FLOOR_Y = -1.35;
const TARGET_MODEL_HEIGHT = 2.75;

const BOX_FACE_PALETTES = [
  { from: "#1f4dff", to: "#00d4ff", accent: "#c8ff00", label: "3D" },
  { from: "#ff3d00", to: "#ff9900", accent: "#ffffff", label: "WP" },
  { from: "#0b0b0c", to: "#1f4dff", accent: "#c8ff00", label: "LOAD" },
  { from: "#7c3aed", to: "#ec4899", accent: "#c8ff00", label: "3D" },
  { from: "#059669", to: "#c8ff00", accent: "#0b0b0c", label: "WP" },
  { from: "#f59e0b", to: "#ff3d00", accent: "#ffffff", label: "3D" },
] as const;

function createFaceTexture(
  from: string,
  to: string,
  accent: string,
  label: string
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, from);
    grad.addColorStop(1, to);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Diagonal geometric stripe accent
    ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
    ctx.beginPath();
    ctx.moveTo(0, size * 0.65);
    ctx.lineTo(size, size * 0.2);
    ctx.lineTo(size, size * 0.42);
    ctx.lineTo(0, size * 0.87);
    ctx.closePath();
    ctx.fill();

    // Inner frame border
    ctx.strokeStyle = accent;
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, size - 36, size - 36);

    // Corner dots
    ctx.fillStyle = accent;
    for (const [cx, cy] of [
      [38, 38],
      [size - 38, 38],
      [38, size - 38],
      [size - 38, size - 38],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Centered bold label
    ctx.fillStyle = accent;
    ctx.font = "900 56px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, size / 2, size / 2 + 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function LoadingProductBox({ hovered }: { hovered: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const { textures, edgesGeometry } = useMemo(() => {
    const faceTextures = BOX_FACE_PALETTES.map((p) =>
      createFaceTexture(p.from, p.to, p.accent, p.label)
    );
    const boxGeo = new THREE.BoxGeometry(1.05, 1.05, 1.05);
    const edges = new THREE.EdgesGeometry(boxGeo);
    boxGeo.dispose();
    return { textures: faceTextures, edgesGeometry: edges };
  }, []);

  useEffect(() => {
    return () => {
      textures.forEach((t) => t.dispose());
      edgesGeometry.dispose();
    };
  }, [textures, edgesGeometry]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (group) {
      group.position.y = Math.sin(state.clock.elapsedTime * 1.8) * 0.1;
      const targetScale = hovered ? 1.12 : 1;
      group.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, targetScale),
        0.12
      );
      if (!hovered) {
        group.rotation.y += delta * 0.55;
        group.rotation.x = Math.sin(state.clock.elapsedTime * 0.7) * 0.22;
      }
    }
    if (ringRef.current) {
      ringRef.current.rotation.z -= delta * 0.85;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[1.05, 1.05, 1.05]} />
        {textures
          ? textures.map((tex, idx) => (
              <meshStandardMaterial
                key={idx}
                attach={`material-${idx}`}
                map={tex}
                roughness={0.28}
                metalness={0.18}
              />
            ))
          : (
            <meshStandardMaterial
              color="#1f4dff"
              roughness={0.3}
              metalness={0.25}
            />
          )}
      </mesh>

      {edgesGeometry && (
        <lineSegments geometry={edgesGeometry}>
          <lineBasicMaterial color="#c8ff00" />
        </lineSegments>
      )}

      <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0.3, 0]}>
        <torusGeometry args={[0.92, 0.025, 12, 64]} />
        <meshStandardMaterial
          color="#c8ff00"
          emissive="#c8ff00"
          emissiveIntensity={0.45}
          roughness={0.25}
          metalness={0.6}
        />
      </mesh>
    </group>
  );
}

function normalizeModel(root: THREE.Object3D) {
  root.updateMatrixWorld(true);
  const initialBox = new THREE.Box3().setFromObject(root);
  const initialSize = new THREE.Vector3();
  initialBox.getSize(initialSize);

  // Guard against Z-up exports lying flat
  if (initialSize.z > initialSize.y * 1.5 && initialSize.z > initialSize.x) {
    root.rotation.x = -Math.PI / 2;
    root.updateMatrixWorld(true);
  }

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxAxis = Math.max(size.y, size.x, size.z, 0.001);
  const scale = TARGET_MODEL_HEIGHT / maxAxis;

  root.scale.setScalar(scale);
  root.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(root);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);

  root.position.x -= scaledCenter.x;
  root.position.z -= scaledCenter.z;
  root.position.y += FLOOR_Y - scaledBox.min.y;
  root.updateMatrixWorld(true);
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      const materials = Array.isArray(obj.material)
        ? obj.material
        : [obj.material];
      for (const mat of materials) {
        if (!mat) continue;
        const std = mat as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        std.metalnessMap?.dispose();
        std.emissiveMap?.dispose();
        mat.dispose();
      }
    }
  });
}

type MaterialMode = "disabled" | "basic" | "wireframe" | "lambert" | "standard";

function CharacterModel({
  gltf,
  playAnimation,
  materialMode,
  highQuality,
}: {
  gltf: GLTF;
  playAnimation: boolean;
  materialMode: MaterialMode;
  highQuality: boolean;
}) {
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const originalMaterialsRef = useRef<
    Map<THREE.Mesh, THREE.Material | THREE.Material[]>
  >(new Map());
  const lambertCacheRef = useRef<
    Map<THREE.Mesh, THREE.Material | THREE.Material[]>
  >(new Map());

  const sharedOverrides = useMemo(() => {
    const disabled = new THREE.MeshLambertMaterial({
      color: "#b4b4bd",
      side: THREE.DoubleSide,
    });
    const basic = new THREE.MeshBasicMaterial({
      color: "#c8cbd4",
      side: THREE.DoubleSide,
    });
    const wireframe = new THREE.MeshBasicMaterial({
      color: "#c8ff00",
      wireframe: true,
    });
    return { disabled, basic, wireframe };
  }, []);

  useEffect(() => {
    return () => {
      sharedOverrides.disabled.dispose();
      sharedOverrides.basic.dispose();
      sharedOverrides.wireframe.dispose();
    };
  }, [sharedOverrides]);

  useEffect(() => {
    const model = gltf.scene;
    const origMap = originalMaterialsRef.current;
    const lambMap = lambertCacheRef.current;
    origMap.clear();
    lambMap.clear();

    model.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        origMap.set(obj, obj.material);
      }
    });

    if (gltf.animations.length > 0) {
      const mixer = new THREE.AnimationMixer(model);
      const action = mixer.clipAction(gltf.animations[0]);
      action.play();
      mixerRef.current = mixer;
    }

    return () => {
      // Restore original materials so root disposal cleans them up cleanly
      for (const [mesh, orig] of origMap.entries()) {
        mesh.material = orig;
      }
      for (const cached of lambMap.values()) {
        const list = Array.isArray(cached) ? cached : [cached];
        list.forEach((m) => m.dispose());
      }
      origMap.clear();
      lambMap.clear();
      mixerRef.current?.stopAllAction();
      mixerRef.current = null;
    };
  }, [gltf]);

  useEffect(() => {
    const model = gltf.scene;
    const origMap = originalMaterialsRef.current;
    const lambMap = lambertCacheRef.current;

    const toLambert = (mat: THREE.Material): THREE.Material => {
      const std = mat as THREE.MeshStandardMaterial;
      return new THREE.MeshLambertMaterial({
        color: std.color ? std.color.clone() : new THREE.Color("#d4d4d8"),
        map: std.map ?? null,
        side: THREE.DoubleSide,
      });
    };

    model.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow = highQuality;
      obj.receiveShadow = highQuality;

      if (materialMode === "disabled") {
        obj.material = sharedOverrides.disabled;
      } else if (materialMode === "basic") {
        obj.material = sharedOverrides.basic;
      } else if (materialMode === "wireframe") {
        obj.material = sharedOverrides.wireframe;
      } else if (materialMode === "lambert") {
        let cached = lambMap.get(obj);
        if (!cached) {
          const orig = origMap.get(obj) ?? obj.material;
          cached = Array.isArray(orig) ? orig.map(toLambert) : toLambert(orig);
          lambMap.set(obj, cached);
        }
        obj.material = cached;
      } else {
        const orig = origMap.get(obj);
        if (orig) obj.material = orig;
      }
    });
  }, [gltf, materialMode, highQuality, sharedOverrides]);

  useFrame((_state, delta) => {
    if (playAnimation && mixerRef.current) {
      mixerRef.current.update(delta);
    }
  });

  return <primitive object={gltf.scene} />;
}

export function Product3DBox({
  title,
  modelUrl = DEFAULT_MODEL_URL,
}: Product3DBoxProps) {
  const [autoRotate, setAutoRotate] = useState(false);
  const [playAnimation, setPlayAnimation] = useState(false);
  const [materialMode, setMaterialMode] = useState<MaterialMode>("disabled");
  const [highQuality, setHighQuality] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(true);
  const [hovered, setHovered] = useState(false);

  const [gltf, setGltf] = useState<GLTF | null>(null);
  const [progress, setProgress] = useState<number>(0);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loader = new GLTFLoader();
    loader.register((parser) => createSpecGlossPlugin(parser));
    let loadedScene: THREE.Object3D | null = null;

    loader.load(
      modelUrl,
      (loaded) => {
        if (!active) {
          disposeObjectTree(loaded.scene);
          return;
        }
        normalizeModel(loaded.scene);
        loadedScene = loaded.scene;
        setProgress(100);
        setLoadError(null);
        setGltf(loaded);
      },
      (event) => {
        if (!active) return;
        if (event.lengthComputable && event.total > 0) {
          setProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
        }
      },
      (err) => {
        if (!active) return;
        console.error("GLB load error:", err);
        setLoadError("Unable to load 3D character model");
      }
    );

    return () => {
      active = false;
      if (loadedScene) {
        disposeObjectTree(loadedScene);
      }
    };
  }, [modelUrl]);

  const isLoadingModel = !gltf && !loadError;
  const hasAnimations = Boolean(gltf && gltf.animations.length > 0);
  const materialsDisabled = materialMode === "disabled";

  return (
    <div
      className="relative w-full h-full bg-[#111114]"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      aria-label={`Interactive 3D preview for ${title}`}
    >
      <Canvas
        key={highQuality ? "hq" : "low"}
        shadows={highQuality}
        dpr={highQuality ? [1, 2] : 1}
        gl={{
          antialias: highQuality,
          powerPreference: highQuality ? "high-performance" : "low-power",
        }}
        camera={{ position: [0.4, 0.35, 4.1], fov: 40 }}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      >
        <color attach="background" args={["#111114"]} />

        {/* Low-spec lighting by default; studio rig only when High Quality is enabled */}
        <ambientLight intensity={highQuality ? 0.85 : 1.0} />
        <directionalLight
          position={[4, 6, 5]}
          intensity={highQuality ? 1.75 : 1.15}
          castShadow={highQuality}
          shadow-mapSize={highQuality ? [1024, 1024] : [512, 512]}
        />
        {highQuality && (
          <>
            <hemisphereLight args={["#f7f5f0", "#1f4dff", 0.65]} />
            <directionalLight
              position={[-4, 3, -3]}
              intensity={0.65}
              color="#c8ff00"
            />
            <pointLight position={[2, 1, -4]} intensity={0.55} color="#1f4dff" />
          </>
        )}

        {gltf ? (
          <CharacterModel
            gltf={gltf}
            playAnimation={playAnimation}
            materialMode={materialMode}
            highQuality={highQuality}
          />
        ) : (
          <LoadingProductBox hovered={hovered} />
        )}

        {highQuality && (
          <ContactShadows
            position={[0, FLOOR_Y, 0]}
            opacity={0.5}
            scale={6}
            blur={2.2}
            far={4}
          />
        )}

        <OrbitControls
          enablePan={false}
          enableDamping={highQuality}
          target={[0, 0, 0]}
          minDistance={1.8}
          maxDistance={7.5}
          autoRotate={autoRotate}
          autoRotateSpeed={gltf ? 1.1 : 1.8}
        />
      </Canvas>

      {/* Top-Left Status / Loading Progress Pill */}
      <div className="pointer-events-none absolute top-5 left-5 flex flex-col gap-1.5 px-3.5 py-2 rounded-2xl bg-black/70 border border-white/15 backdrop-blur-md min-w-[170px]">
        <div className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${
              loadError
                ? "bg-red-400"
                : gltf
                ? "bg-[#c8ff00]"
                : "bg-[#c8ff00] animate-pulse"
            }`}
          />
          <span className="text-[10px] font-brand-mono uppercase tracking-[0.18em] text-white font-bold">
            {loadError
              ? "3D Box Fallback"
              : gltf
              ? highQuality
                ? "3D • Standard"
                : "3D • Low Specs"
              : progress > 0
              ? `Loading Model ${progress}%`
              : "Loading Model..."}
          </span>
        </div>
        {isLoadingModel && (
          <div className="h-1 w-full bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#c8ff00] rounded-full transition-all duration-200"
              style={{ width: `${Math.max(6, progress)}%` }}
            />
          </div>
        )}
        {loadError && (
          <span className="text-[10px] font-brand-mono text-red-300">
            {loadError}
          </span>
        )}
      </div>

      {/* Bottom Options Panel */}
      <div className="absolute bottom-4 inset-x-4 flex flex-col gap-2 pointer-events-none">
        {optionsOpen && (
          <div className="pointer-events-auto flex flex-wrap items-center gap-2 p-2.5 rounded-2xl bg-black/75 border border-white/15 backdrop-blur-md">
            <label className="flex items-center gap-2 text-[10px] font-brand-mono uppercase tracking-wider text-white/75">
              <span>Material</span>
              <select
                aria-label="Select 3D material mode"
                value={materialMode}
                onChange={(e) => setMaterialMode(e.target.value as MaterialMode)}
                className="h-8 px-2.5 rounded-lg bg-[#18181b] border border-white/20 text-white text-[11px] font-brand-mono outline-none focus:border-[#c8ff00] cursor-pointer"
              >
                <option value="disabled">Disabled (Low-Spec Clay)</option>
                <option value="basic">Unlit Flat</option>
                <option value="wireframe">Wireframe</option>
                <option value="lambert">Diffuse Only (Lambert)</option>
                <option value="standard">Standard PBR (Full)</option>
              </select>
            </label>

            <button
              type="button"
              onClick={() =>
                setMaterialMode((prev) =>
                  prev === "disabled" ? "standard" : "disabled"
                )
              }
              className={`h-8 px-3 rounded-lg border text-[10px] font-brand-mono font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                materialsDisabled
                  ? "bg-[#ff3d00]/20 text-[#ff8a65] border-[#ff3d00]/50 hover:bg-[#c8ff00] hover:text-[#0b0b0c] hover:border-[#c8ff00]"
                  : "bg-white/10 text-white border-white/20 hover:bg-[#ff3d00] hover:border-[#ff3d00]"
              }`}
            >
              {materialsDisabled ? "Enable Material" : "Disable Material"}
            </button>

            <button
              type="button"
              onClick={() => setHighQuality((prev) => !prev)}
              className={`h-8 px-3 rounded-lg border text-[10px] font-brand-mono font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                highQuality
                  ? "bg-[#c8ff00] text-[#0b0b0c] border-[#c8ff00]"
                  : "bg-white/10 text-white border-white/20 hover:bg-white/20"
              }`}
            >
              {highQuality ? "Quality: High" : "Quality: Low"}
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setOptionsOpen((prev) => !prev)}
            className="pointer-events-auto px-3 py-1.5 rounded-full bg-black/70 border border-white/20 text-white text-[10px] font-brand-mono font-bold uppercase tracking-widest backdrop-blur-md hover:bg-[#c8ff00] hover:text-[#0b0b0c] transition-colors cursor-pointer"
          >
            {optionsOpen ? "Hide Options" : "Options"}
          </button>

          <div className="flex items-center gap-2 pointer-events-auto">
            {hasAnimations && (
              <button
                type="button"
                onClick={() => setPlayAnimation((prev) => !prev)}
                className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-[#c8ff00] hover:text-[#0b0b0c] text-white border border-white/20 text-[10px] font-brand-mono font-bold uppercase tracking-widest backdrop-blur-md transition-colors cursor-pointer"
              >
                {playAnimation ? "Pause Pose" : "Play Pose"}
              </button>
            )}
            <button
              type="button"
              onClick={() => setAutoRotate((prev) => !prev)}
              className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-[#c8ff00] hover:text-[#0b0b0c] text-white border border-white/20 text-[10px] font-brand-mono font-bold uppercase tracking-widest backdrop-blur-md transition-colors cursor-pointer"
            >
              {autoRotate ? "Pause Spin" : "Auto Spin"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
