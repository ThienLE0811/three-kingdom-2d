type Child = Node | string | null | false | undefined;
type Props = Record<string, unknown>;

/** Tạo phần tử: h('button', { class: 'x', onclick: fn }, 'chữ') */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false || v === null) continue;
    if (k === 'class') el.className = String(v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c) el.append(c);
  return el;
}

export function setText(el: HTMLElement, text: string): void {
  if (el.textContent !== text) el.textContent = text;
}

export function starRow(n: number): HTMLElement {
  return h('span', { class: 'stars', role: 'img', 'aria-label': `${n} trên 3 sao` }, h('span', { class: 'on' }, '★'.repeat(n)), h('span', { class: 'off' }, '★'.repeat(3 - n)));
}

/** Hộp thoại chuẩn của trình duyệt: tự giữ tiêu điểm và đóng bằng Esc. */
export function openDialog(cls: string, label: string, body: HTMLElement[], opts: { closable?: boolean; onClose?: () => void } = {}): HTMLDialogElement {
  const d = h('dialog', { class: cls, 'aria-label': label }, ...body);
  d.addEventListener('cancel', (e) => { if (opts.closable === false) e.preventDefault(); });
  d.addEventListener('close', () => { d.remove(); opts.onClose?.(); });
  if (opts.closable !== false) d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  document.body.append(d);
  d.showModal();
  return d;
}

/** Thay toàn bộ nội dung, bỏ qua các phần tử rỗng. */
export function fill(el: HTMLElement, ...children: Child[]): void {
  el.replaceChildren(...children.filter((c): c is Node | string => !!c));
}

/** Sao chép mã trong ô, rồi báo kết quả vào `note`. */
export async function copyField(field: HTMLInputElement, note: HTMLElement): Promise<void> {
  try {
    await navigator.clipboard.writeText(field.value);
    setText(note, 'Đã sao chép mã.');
  } catch {
    field.focus();
    field.select();
    setText(note, 'Trình duyệt không cho tự sao chép. Mã đã được bôi đen, bạn sao chép bằng tay nhé.');
  }
}
