import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import model from "./crystal.glb";
import texture from "./basalt.png";

export async function createReef(
  canvas: HTMLCanvasElement,
  pick: () => void,
  signal: AbortSignal,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-5, 5, 3, -3, 0.1, 60);
  camera.position.set(6, 7, 10);
  camera.lookAt(0, 0.2, 0);
  scene.add(new T.HemisphereLight(0xf7fffb, 0x515588, 2.3));
  const key = new T.DirectionalLight(0xffeaca, 3);
  key.position.set(-4, 7, 4);
  scene.add(key);
  const reef = new T.Group();
  scene.add(reef);
  const geometry = new T.CylinderGeometry(3.5, 2.7, 0.58, 8);
  const map = new T.TextureLoader().load(texture);
  map.colorSpace = T.SRGBColorSpace;
  const rock = new T.MeshStandardMaterial({
    color: 0x75838c,
    map,
    flatShading: true,
  });
  const island = new T.Mesh(geometry, rock);
  island.position.y = -0.45;
  reef.add(island);
  const crystals: T.Mesh[] = [];
  const materials = [0x74e7c7, 0xba9cff, 0xffb677].map(
    (color) =>
      new T.MeshStandardMaterial({
        color,
        flatShading: true,
        metalness: 0.32,
        roughness: 0.29,
        emissive: color,
        emissiveIntensity: 0.1,
      }),
  );
  let shard: T.BufferGeometry | undefined;
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const half = Math.max(2.55, (3.95 * h) / w);
    camera.top = half;
    camera.bottom = -half;
    camera.left = (-half * w) / h;
    camera.right = -camera.left;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  const ray = new T.Raycaster();
  const tap = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - r.left)) / r.width - 1,
        1 - (2 * (e.clientY - r.top)) / r.height,
      ),
      camera,
    );
    if (
      ray.intersectObjects(
        crystals.filter((x) => x.visible),
        false,
      ).length
    )
      pick();
  };
  canvas.addEventListener("pointerup", tap);
  let disposed = false;
  function close() {
    if (disposed) return;
    disposed = true;
    observer.disconnect();
    canvas.removeEventListener("pointerup", tap);
    renderer.setAnimationLoop(null);
    shard?.dispose();
    geometry.dispose();
    map.dispose();
    rock.dispose();
    materials.forEach((m) => m.dispose());
    renderer.dispose();
  }
  signal.addEventListener("abort", close, { once: true });
  try {
    const gltf = await new GLTFLoader().loadAsync(model);
    const mesh = gltf.scene.children[0] as T.Mesh;
    shard = mesh.geometry;
    (mesh.material as T.Material).dispose();
    if (signal.aborted) {
      shard.dispose();
      return;
    }
    for (let i = 0; i < 15; i++) {
      const a = i * 2.39996,
        radius = 0.72 * Math.sqrt(i);
      const crystal = new T.Mesh(shard, materials[i % 3]);
      crystal.position.set(Math.cos(a) * radius, -0.14, Math.sin(a) * radius);
      crystal.rotation.y = a;
      crystal.scale.setScalar(0.72 + (0.26 * ((i * 7) % 5)) / 4);
      reef.add(crystal);
      crystals.push(crystal);
    }
    renderer.setAnimationLoop((time) => {
      if (!document.hidden) {
        reef.rotation.y = 0.15 * Math.sin(time * 0.00022);
        renderer.render(scene, camera);
      }
    });
    return (left: number) =>
      crystals.forEach((c, i) => {
        c.visible = i < left;
      });
  } catch (error) {
    close();
    throw error;
  }
}
