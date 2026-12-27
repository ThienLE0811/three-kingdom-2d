/**
 * Phòng chụp: dựng ánh sáng, chụp mô hình 3D thành ảnh nền trong suốt rồi thêm viền mực.
 * Trận đánh chỉ dán ảnh đã chụp, nên số quân trên bản đồ không làm nặng phần 3D.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Look } from '../data/types';
import { buildFigure, buildRam, type Action, type Rig } from './model';

/** Khung chụp theo đơn vị trận đánh: [trái, trên, phải, dưới], gốc ở chân, y hướng xuống. */
export type Box = [number, number, number, number];

const SUPER = 2;
const BIGGEST = 3072;

export interface Lens {
  /** Góc máy nhìn xuống, radian. */
  pitch: number;
  /** Độ dày và màu nét viền; độ dày 0 là không viền. */
  line: number;
  ink: string;
  /** Tô thêm sáng tối theo chiều cao và để viền ngả theo màu áo. */
  soft?: boolean;
  /** Nửa bề rộng vùng tính bóng đổ. */
  span: number;
}
const FIGURE: Lens = { pitch: 0.2, line: 0.72, ink: '#1c1012', span: 75, soft: true };

interface Studio { gl: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.OrthographicCamera; stage: THREE.Group; key: THREE.DirectionalLight }
let studio: Studio | null | undefined;

function open(): Studio | null {
  if (studio !== undefined) return studio;
  try {
    const gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
    gl.setPixelRatio(1);
    // Hỏi nhật ký shader buộc trình duyệt chờ biên dịch xong, chỉ cần khi đang sửa mã
    gl.debug.checkShaderErrors = import.meta.env.DEV;
    gl.setSize(512, 512, false);
    gl.setClearColor(0, 0);
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFShadowMap;
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.toneMappingExposure = 1.12;
    // Mất GPU giữa chừng: chuyển sang nét vẽ phẳng thay vì để nhân vật biến mất.
    gl.domElement.addEventListener('webglcontextlost', () => { studio = null; });
    const scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    pm.dispose();
    scene.add(new THREE.HemisphereLight('#fff6e4', '#3f6f78', 1.15));
    const key = new THREE.DirectionalLight('#fff0d2', 2.7);
    key.position.set(-70, 130, 110);
    key.target.position.set(0, 30, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 340 });
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.6;
    key.shadow.radius = 3;
    const rim = new THREE.DirectionalLight('#a8e2ff', 2.3);
    rim.position.set(90, 60, -90);
    scene.add(key, key.target, rim);
    const stage = new THREE.Group();
    scene.add(stage);
    studio = { gl, scene, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900), stage, key };
  } catch {
    studio = null;
  }
  return studio;
}

const rigs = new Map<string, Rig>();
const RAM = 'ram';

function rigFor(key: string, look: Look | null): Rig {
  let rig = rigs.get(key);
  if (rig) rigs.delete(key);
  else rig = look ? buildFigure(look) : buildRam();
  rigs.set(key, rig);
  if (rigs.size > 48) {
    const [old, dead] = rigs.entries().next().value!;
    rigs.delete(old);
    dead.root.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
  }
  return rig;
}

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  return [cv, cv.getContext('2d')!];
}

/** Chụp một tư thế. Trả về null nếu máy không chạy được WebGL. `look` là null thì chụp xe húc thành. */
export function shoot(key: string, look: Look | null, action: Action, k: number, box: Box, scale: number, turn = 0): HTMLCanvasElement | null {
  if (!open()) return null;
  const rig = rigFor(look ? key : RAM, look);
  rig.pose(action, k);
  rig.root.rotation.y += turn;
  return capture(rig.root, box, scale, FIGURE);
}

/** Nặn sẵn nhân vật để lúc chụp đỡ lâu. */
export function mold(key: string, look: Look): void {
  if (open()) rigFor(key, look);
}

export const canShoot = () => !!open();

/** Chờ card đồ họa làm xong các lệnh đã gửi, mà không giữ luồng chính. */
export async function settled(): Promise<void> {
  const gl = open()?.gl.getContext() as WebGL2RenderingContext | undefined;
  const fence = gl?.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!gl || !fence) return;
  gl.flush();
  do await new Promise((r) => setTimeout(r, 8));
  while (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED);
  gl.deleteSync(fence);
}

/** Chụp cảnh vật: nặn ra, chụp một lần rồi bỏ mô hình. */
export function shootOnce(build: () => THREE.Object3D, box: Box, scale: number, lens: Lens): HTMLCanvasElement | null {
  return open() && shootThing(build(), box, scale, lens);
}

export function shootThing(thing: THREE.Object3D, box: Box, scale: number, lens: Lens): HTMLCanvasElement | null {
  if (!open()) return null;
  const cv = capture(thing, box, scale, lens);
  thing.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
  return cv;
}

/** Biên dịch trước chất liệu ở luồng phụ của trình duyệt, để vào trận không bị khựng. */
export async function precompile(thing: THREE.Object3D): Promise<void> {
  const s = open();
  if (s) await s.gl.compileAsync(thing, s.cam, s.scene).catch(() => {});
}

function capture(thing: THREE.Object3D, box: Box, scale: number, lens: Lens): HTMLCanvasElement {
  const s = open()!;
  const [x0, y0, x1, y1] = box;
  const w = Math.ceil((x1 - x0) * scale), h = Math.ceil((y1 - y0) * scale);
  const fine = Math.max(w, h) > 1024 ? 1 : SUPER;
  const W = Math.min(BIGGEST, w * fine), H = Math.min(BIGGEST, h * fine);
  const { gl, cam } = s;
  if (gl.domElement.width < W || gl.domElement.height < H) gl.setSize(Math.max(W, gl.domElement.width), Math.max(H, gl.domElement.height), false);
  s.stage.clear();
  s.stage.add(thing);
  const sun = s.key.shadow.camera;
  if (sun.right !== lens.span) {
    // Cảnh rộng thì lùi đèn ra xa, giữ nguyên hướng nắng
    const far = lens.span / 75;
    s.key.position.set(-70 * far, 30 + 100 * far, 110 * far);
    s.key.shadow.normalBias = Math.max(0.6, far * 0.18);
    Object.assign(sun, { left: -lens.span, right: lens.span, top: lens.span, bottom: -lens.span, near: 10, far: 340 * far });
    sun.updateProjectionMatrix();
  }
  Object.assign(cam, { left: x0, right: x1, top: -y0, bottom: -y1 });
  cam.position.set(0, Math.sin(lens.pitch) * 400, Math.cos(lens.pitch) * 400);
  cam.rotation.set(-lens.pitch, 0, 0);
  cam.updateProjectionMatrix();
  gl.setViewport(0, 0, W, H);
  gl.setScissor(0, 0, W, H);
  gl.setScissorTest(true);
  gl.render(s.scene, cam);

  const [flat, f] = canvas(w, h);
  f.imageSmoothingQuality = 'high';
  f.drawImage(gl.domElement, 0, gl.domElement.height - H, W, H, 0, 0, w, h);
  // Ảnh lớn chụp xong thì trả lại bộ nhớ GPU
  if (Math.max(W, H) > 2048) gl.setSize(1024, 1024, false);
  if (!lens.line) return flat;
  if (lens.soft) {
    // Chân ngả lạnh và tối dần, phần trên hứng nắng: khối nhìn nặng và nổi hơn
    f.globalCompositeOperation = 'source-atop';
    const foot = f.createLinearGradient(0, h * ((-34 - y0) / (y1 - y0)), 0, h * (-y0 / (y1 - y0)));
    foot.addColorStop(0, 'rgba(22,20,58,0)');
    foot.addColorStop(1, 'rgba(22,20,58,0.2)');
    f.fillStyle = foot;
    f.fillRect(0, 0, w, h);
    const sky = f.createLinearGradient(w * 0.2, 0, w * 0.6, h * 0.7);
    sky.addColorStop(0, 'rgba(255,244,210,0.07)');
    sky.addColorStop(1, 'rgba(255,244,210,0)');
    f.fillStyle = sky;
    f.fillRect(0, 0, w, h);
    f.globalCompositeOperation = 'source-over';
  }
  // Nét viền giữ lại chút màu của chỗ nó ôm, dịu hơn viền một màu
  const [ink, i] = canvas(w, h);
  i.drawImage(flat, 0, 0);
  i.globalCompositeOperation = 'source-atop';
  i.globalAlpha = lens.soft ? 0.8 : 1;
  i.fillStyle = lens.ink;
  i.fillRect(0, 0, w, h);
  const [out, o] = canvas(w, h);
  const r = lens.line * scale;
  for (let a = 0; a < 12; a++) o.drawImage(ink, Math.cos((a * Math.PI) / 6) * r, Math.sin((a * Math.PI) / 6) * r);
  o.drawImage(flat, 0, 0);
  return out;
}
