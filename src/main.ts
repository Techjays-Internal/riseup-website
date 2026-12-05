import './style.css';
import { loadSite, type SiteData } from './api';
import { COMMANDS, DEFAULT_WEEKS, DOWNLOADS, FACTS, FAQ, PIPELINE, TRACKS, type Week } from './content';
import { el, fmtDate, fmtDay, fmtDuration, fmtIST } from './dom';
import { renderLeaderboard } from './leaderboard';
import { startSun, type SkyLayout } from './sun';
import { startTerminal } from './terminal';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

let weeks: Week[] = DEFAULT_WEEKS;
let live = false;
let site: SiteData | null = null;
const sortedWeeks = () => [...weeks].sort((a, b) => a.number - b.number);

// ---------------------------------------------------------------------------
// Hero: fitted wordmark and the sunrise
// ---------------------------------------------------------------------------

function fit(node: HTMLElement) {
  const box = node.parentElement!;
  node.style.fontSize = '100px';
  const w = node.scrollWidth;
  if (w > 0) node.style.fontSize = `${(100 * box.clientWidth) / w}px`;
}
const fitAll = () => document.querySelectorAll<HTMLElement>('.fit').forEach(fit);
fitAll();
document.fonts?.ready.then(fitAll);
window.addEventListener('resize', fitAll);

const heroPin = $('top');
const heroFoot = $('hero-foot');
const canvas = document.querySelector<HTMLCanvasElement>('.hero-canvas')!;
const heroRise = () => {
  if (reduceMotion.matches) return 0.3;
  const r = heroPin.getBoundingClientRect();
  const span = r.height - window.innerHeight;
  return span > 0 ? clamp01(-r.top / span) : 0;
};
const skyLayout = (): SkyLayout => {
  const c = canvas.getBoundingClientRect();
  const f = heroFoot.getBoundingClientRect();
  return {
    horizon: Math.max(0, c.bottom - f.top),
    sunX: c.width * 0.69,
    // The title box isn't transformed during the intro, unlike the words inside it.
    cap: Math.max(0, f.top - $('hero-title').getBoundingClientRect().top),
  };
};
if (!startSun(canvas, heroRise, skyLayout)) document.body.classList.add('no-webgl');
requestAnimationFrame(() => document.body.classList.add('is-loaded'));
setTimeout(() => document.body.classList.add('is-settled'), 1700);

// ---------------------------------------------------------------------------
// Status
// ---------------------------------------------------------------------------

type State = 'upcoming' | 'open' | 'showtell' | 'closed' | 'done';

/** The week's show and tell (YYYY-MM-DD, IST); if the Sheet has none, the first Saturday on or after the deadline. */
const showDay = (w: Week) => {
  if (w.show_and_tell) return w.show_and_tell;
  const ist = new Date(Date.parse(w.closes_at) + 330 * 60000);
  ist.setUTCDate(ist.getUTCDate() + ((6 - ist.getUTCDay() + 7) % 7));
  return ist.toISOString().slice(0, 10);
};
/** A week is over at the end of its show and tell day. */
const weekEnd = (w: Week) => Date.parse(`${showDay(w)}T23:59:59+05:30`);

/** The week people should care about now: the live active flag if we have it, otherwise by date. */
function currentWeek(now: number): { week: Week | null; state: State } {
  const sorted = sortedWeeks();
  const active = live ? sorted.find((w) => w.active) : sorted.find((w) => now <= weekEnd(w));
  const w = active || sorted.find((x) => Date.parse(x.opens_at) > now) || null;
  if (!w) return { week: sorted[sorted.length - 1] || null, state: 'done' };
  if (now < Date.parse(w.opens_at)) return { week: w, state: 'upcoming' };
  if (now <= Date.parse(w.closes_at)) return { week: w, state: 'open' };
  if (now <= weekEnd(w)) return { week: w, state: 'showtell' };
  return { week: w, state: 'closed' };
}

const weekState = (w: Week, now: number) =>
  now > weekEnd(w) ? 'Closed' : now > Date.parse(w.closes_at) ? 'Show and tell' : now >= Date.parse(w.opens_at) ? 'Open now' : 'Upcoming';
const todayIST = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);

function renderStatus() {
  const now = Date.now();
  const { week, state } = currentWeek(now);
  const box = $('status');
  box.dataset.state = state;
  const text = box.querySelector('.status-text')!;
  if (!week) text.textContent = 'The schedule will appear here soon.';
  else if (state === 'open') text.textContent = `Week ${week.number} is open. ${fmtDuration(Date.parse(week.closes_at) - now)} left to submit, until ${fmtIST(week.closes_at)}. Show and tell is ${fmtDate(showDay(week))}.`;
  else if (state === 'upcoming') text.textContent = `Week ${week.number} opens in ${fmtDuration(Date.parse(week.opens_at) - now)}, on ${fmtIST(week.opens_at)}.`;
  else if (state === 'showtell') text.textContent = showDay(week) === todayIST()
    ? `Week ${week.number} submissions are closed. Show and tell is today.`
    : `Week ${week.number} submissions are closed. Show and tell is ${fmtDate(showDay(week))}.`;
  else if (state === 'closed') text.textContent = `Week ${week.number} is complete. Scores are being reviewed.`;
  else text.textContent = 'The bootcamp has finished. Thanks for climbing with us.';

  const ws = sortedWeeks();
  if (ws.length) $('hero-dates').textContent = programSpan(ws);
}

// ---------------------------------------------------------------------------
// Intro facts and schedule
// ---------------------------------------------------------------------------

/** "30 Nov to 19 Dec": first opening to the last show and tell. */
function programSpan(ws: Week[]) {
  const last = fmtDate(showDay(ws[ws.length - 1])).replace(/^\S+ /, '');
  return `${fmtDay(ws[0].opens_at)} to ${last}`;
}

function renderFacts() {
  const ws = sortedWeeks();
  const span = ws.length ? `weeks, ${programSpan(ws)}` : FACTS[0].label;
  $('facts').replaceChildren(...FACTS.map((f, i) =>
    el('div', { class: 'fact' }, el('dt', {}, f.value), el('dd', {}, i === 0 ? span : f.label))));
}

function renderSchedule() {
  const now = Date.now();
  const ws = sortedWeeks().slice(0, 3);
  const head = el('thead', {}, el('tr', {},
    el('th', { scope: 'col', class: 'col-track' }, 'Track'),
    ...ws.map((w) => {
      const state = weekState(w, now);
      return el('th', { scope: 'col', class: state === 'Open now' ? 'is-open' : '' },
        el('span', { class: 'th-week' }, `Week ${w.number}`),
        el('span', { class: 'th-dates' }, `${fmtDay(w.opens_at)} to ${fmtDay(w.closes_at)}`),
        el('span', { class: 'th-show' }, `Show and tell ${fmtDate(showDay(w))}`),
        el('span', { class: `pill pill-${state === 'Open now' ? 'open' : state === 'Show and tell' ? 'show' : state === 'Closed' ? 'closed' : 'next'}` }, state));
    })));
  const openIdx = ws.findIndex((w) => weekState(w, now) === 'Open now');
  const body = el('tbody', {}, ...TRACKS.map((t) => el('tr', {},
    el('th', { scope: 'row', class: 'col-track' }, t.name),
    ...ws.map((_, i) => el('td', { class: i === openIdx ? 'is-open' : '' }, t.weeks[i])))));
  $('schedule-table').replaceChildren(
    el('caption', { class: 'visually-hidden' }, 'Weekly theme for each track'), head, body);
}

// ---------------------------------------------------------------------------
// How it works
// ---------------------------------------------------------------------------

$('pipeline').replaceChildren(...PIPELINE.map((p) => el('li', {}, el('h3', {}, p.title), el('p', {}, p.body))));
$('commands').replaceChildren(...COMMANDS.map((c) => el('div', { class: 'command' }, el('dt', {}, el('code', {}, c.cmd)), el('dd', {}, c.what))));
startTerminal($('terminal'), $<HTMLButtonElement>('replay'));

// ---------------------------------------------------------------------------
// FAQ and download
// ---------------------------------------------------------------------------

$('faq-list').replaceChildren(...FAQ.map((f) => el('details', { class: 'qa' }, el('summary', {}, f.q), el('p', {}, f.a))));

// The release zips are served by this site (public/downloads, filled by `npm run downloads`).
type OsKey = (typeof DOWNLOADS)[number]['key'];
interface Release { version: string; files: Partial<Record<OsKey, { file: string; bytes: number; sha256: string }>> }
const DOWNLOAD_BASE = `${import.meta.env.BASE_URL}downloads/`;
let release: Release | null = null;
fetch(`${DOWNLOAD_BASE}manifest.json`, { cache: 'no-cache' })
  .then((r) => (r.ok ? r.json() : null))
  .then((m: Release | null) => { release = m && m.files ? m : null; renderDownload(); })
  .catch(() => renderDownload());

function detectOs(): OsKey {
  const ua = navigator.userAgent;
  const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform || navigator.platform || '';
  if (/Win/i.test(platform) || /Windows/i.test(ua)) return 'windows';
  if (/Linux/i.test(platform) && !/Android/i.test(ua)) return /aarch64|arm/i.test(ua + platform) ? 'linux_arm64' : 'linux_x64';
  return 'macos';
}

function renderDownload() {
  const actions = $('download-actions');
  const mine = detectOs();
  const available = DOWNLOADS.filter((x) => release?.files[x.key])
    .sort((a, b) => Number(b.key === mine) - Number(a.key === mine));
  if (available.length) {
    actions.replaceChildren(...available.map((x, i) => {
      const f = release!.files[x.key]!;
      return el('a', { class: `btn ${i === 0 ? 'btn-light' : 'btn-line'}`, href: DOWNLOAD_BASE + f.file, download: f.file },
        x.label, el('span', { class: 'btn-meta' }, `${(f.bytes / 1e6).toFixed(1)} MB`));
    }));
  } else {
    // Fall back to links in the Sheet's config tab, if any.
    const d = site?.downloads || {};
    const link = DOWNLOADS.map((x) => d[x.key]).find(Boolean) || d.all;
    actions.replaceChildren(link
      ? el('a', { class: 'btn btn-light', href: link, target: '_blank', rel: 'noopener' }, 'Download')
      : el('p', { class: 'download-missing' }, 'The download link is in the bootcamp chat.'));
  }
  const note = $('download-note');
  note.replaceChildren(`Run it from your project folder when you’re ready to submit.${release ? ` Version ${release.version}. ` : ''}`);
  if (release) note.append(el('a', { href: `${DOWNLOAD_BASE}SHA256SUMS.txt` }, 'Checksums'));
}

// ---------------------------------------------------------------------------
// Scroll and live data
// ---------------------------------------------------------------------------

let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    $('nav').classList.toggle('is-solid', heroPin.getBoundingClientRect().bottom < 80);
    document.body.style.setProperty('--hero-p', heroRise().toFixed(3));
  });
}
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);

function leaderboardEmptyMessage() {
  const { week, state } = currentWeek(Date.now());
  if (week && state !== 'done') {
    const day = showDay(week);
    const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
    return `Week ${week.number}’s leaderboard will be published ${day === today ? 'today' : `on ${fmtDate(day)}`}.`;
  }
  return 'Each week’s leaderboard is published here on Saturday.';
}

function renderAll() {
  renderStatus();
  renderFacts();
  renderSchedule();
  renderDownload();
  onScroll();
}

renderAll();
$('board-body').replaceChildren(el('p', { class: 'board-loading' }, 'Loading the leaderboard…'));
$('board-body').setAttribute('aria-busy', 'true');

loadSite().then((data) => {
  site = data;
  // Streams that aren't in the Sheet's streams tab come back with their id as the name.
  data?.leaderboards.forEach((w) => w.streams.forEach((s) => {
    const t = TRACKS.find((x) => x.id === s.stream_id);
    if (t && s.display_name === s.stream_id) s.display_name = t.name;
  }));
  if (data && data.weeks.length) {
    weeks = data.weeks;
    live = true;
  }
  renderAll();
  $('board-body').removeAttribute('aria-busy');
  renderLeaderboard($('board-body'), $('week-tabs'), $('stream-tabs'), data ? data.leaderboards : (import.meta.env.VITE_API_URL ? null : []), leaderboardEmptyMessage());
});

setInterval(renderStatus, 30_000);
