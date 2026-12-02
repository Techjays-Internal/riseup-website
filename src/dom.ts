type Attrs = Record<string, string | number | boolean | undefined | ((e: Event) => void)>;
type Child = Node | string | null | undefined | false;

/** Small element builder. Text always goes through textContent, never innerHTML. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (typeof v === 'function') node.addEventListener(k.replace(/^on/, ''), v);
    else if (k === 'class') node.className = String(v);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) node.append(c);
  return node;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
export function svg(tag: string, attrs: Record<string, string | number> = {}, ...children: (Node | string)[]): SVGElement {
  const node = document.createElementNS(SVG_NS, tag) as SVGElement;
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  for (const c of children) node.append(c);
  return node;
}

/**
 * Renders an accessible tab strip (roving tabindex, arrow keys) into `host`.
 * Calls onSelect with the chosen key, including once for the initial selection.
 */
export function tabs(host: HTMLElement, items: { key: string; label: string }[], selected: string, onSelect: (key: string) => void, controls?: string) {
  host.replaceChildren();
  const buttons = items.map((it) =>
    el('button', {
      type: 'button', role: 'tab', class: 'tab', 'data-key': it.key,
      'aria-controls': controls,
      onclick: () => choose(it.key, false),
    }, it.label));
  const choose = (key: string, focus: boolean) => {
    buttons.forEach((b) => {
      const on = b.dataset.key === key;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    onSelect(key);
  };
  host.addEventListener('keydown', (e) => {
    const i = buttons.findIndex((b) => b === document.activeElement);
    if (i < 0) return;
    let j = -1;
    if (e.key === 'ArrowRight') j = (i + 1) % buttons.length;
    else if (e.key === 'ArrowLeft') j = (i - 1 + buttons.length) % buttons.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = buttons.length - 1;
    if (j >= 0) {
      e.preventDefault();
      choose(buttons[j].dataset.key!, true);
    }
  });
  host.append(...buttons);
  choose(items.some((it) => it.key === selected) ? selected : items[0]?.key, false);
}

const IST_DATE = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short' });
const IST_TIME = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
const IST_SHORT = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' });

/** "Fri 4 Dec, 23:59 IST" */
export const fmtIST = (iso: string) => {
  const d = new Date(iso);
  return `${IST_DATE.format(d).replace(',', '')}, ${IST_TIME.format(d)} IST`;
};
/** "Sat 5 Dec" from an IST calendar date (YYYY-MM-DD) */
export const fmtDate = (ymd: string) => IST_DATE.format(new Date(`${ymd}T12:00:00+05:30`)).replace(',', '');

/** "4 Dec" */
export const fmtDay = (iso: string) => IST_SHORT.format(new Date(iso));

/** "3 days, 4 hours" / "5 hours, 12 minutes" / "12 minutes" */
export function fmtDuration(ms: number) {
  const m = Math.max(0, Math.floor(ms / 60000));
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
  const p = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
  if (d > 0) return h ? `${p(d, 'day')}, ${p(h, 'hour')}` : p(d, 'day');
  if (h > 0) return mm ? `${p(h, 'hour')}, ${p(mm, 'minute')}` : p(h, 'hour');
  return mm > 0 ? p(mm, 'minute') : 'less than a minute';
}
