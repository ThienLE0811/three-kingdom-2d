/**
 * Kết nối tới kho dữ liệu của trang trên claude.ai.
 * Chạy ở nơi khác (npm run dev, máy chủ tĩnh) thì không có kho này, game vẫn chơi bình thường.
 */
interface Meta { fromCache: boolean }
export interface DocSnap { id: string; exists: boolean; data(): Record<string, unknown> | undefined; metadata: Meta }
export interface CloudError { code: string }
interface DocRef {
  get(): Promise<DocSnap>;
  set(d: object): Promise<void>;
  delete(): Promise<void>;
  onSnapshot(next: (s: DocSnap) => void, error: (e: CloudError) => void): () => void;
}
export interface Db {
  doc(path: string): DocRef;
  collection(path: string): { onSnapshot(next: (s: { docs: DocSnap[]; metadata: Meta }) => void, error: (e: CloudError) => void): () => void };
}
interface User {
  id(): Promise<string | null>;
  can(name: string): Promise<boolean | null>;
  profiles(ids: string[]): Promise<Record<string, { name: string }>>;
}
interface Host { use(name: 'db'): Promise<Db | null>; use(name: 'user'): Promise<User | null> }

export interface Session {
  db: Db;
  user: User | null;
  /** Mã người chơi do nền tảng cấp, bỏ trống khi không nhận ra ai. */
  me: string | null;
  canWrite: boolean;
}

const host = () => (globalThis as { claude?: Host }).claude;
/** Trang này có thể có kho dữ liệu không? Không thì giao diện ẩn hẳn phần liên quan. */
export const hasCloud = () => typeof host()?.use === 'function';

export async function openSession(): Promise<Session | null> {
  if (!hasCloud()) return null;
  try {
    const [db, user] = await Promise.all([host()!.use('db'), host()!.use('user')]);
    if (!db) return null;
    const me = (await user?.id()) ?? null;
    // null nghĩa là nền tảng không cho biết: cứ cho ghi, lần ghi bị từ chối sẽ quyết định.
    const allowed = (await user?.can('data.write')) ?? true;
    return { db, user, me, canWrite: !!me && allowed };
  } catch {
    return null;
  }
}

/** Lệnh ghi đúng dạng mà bị từ chối nghĩa là tài khoản chỉ được xem. */
export const isRefused = (e: unknown) => (e as CloudError | undefined)?.code === 'invalid_argument';

/** Đọc bản mới nhất trên máy chủ. Bản lưu tạm có thể cũ, ghi đè theo nó sẽ mất dữ liệu. */
export async function readFresh(db: Db, path: string): Promise<DocSnap> {
  const snap = await db.doc(path).get();
  if (snap.metadata.fromCache) throw { code: 'unavailable' } satisfies CloudError;
  return snap;
}

/** Hàng đợi ghi: hai lần ghi chồng nhau lên một tài liệu có thể làm mất điểm cao hơn. */
export function writeQueue(): <T>(job: () => Promise<T>) => Promise<T> {
  let last: Promise<unknown> = Promise.resolve();
  return (job) => {
    const run = last.then(job);
    last = run.catch(() => {});
    return run;
  };
}
