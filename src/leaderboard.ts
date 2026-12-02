import type { StreamBoard, WeekBoard } from './api';
import { el, fmtIST, tabs } from './dom';

const avatarUrl = (login: string) => `https://github.com/${encodeURIComponent(login)}.png?size=64`;

function avatar(login: string) {
  const img = el('img', { class: 'avatar', src: avatarUrl(login), alt: '', loading: 'lazy', width: 32, height: 32 });
  img.addEventListener('error', () => {
    img.replaceWith(el('span', { class: 'avatar avatar-fallback', 'aria-hidden': 'true' }, login.slice(0, 2).toUpperCase()));
  }, { once: true });
  return img;
}

function table(board: StreamBoard) {
  const clamp = (n: number) => Math.max(0, Math.min(100, n));
  return el('table', { class: 'ranks' },
    el('caption', { class: 'visually-hidden' }, `${board.display_name} leaderboard`),
    el('thead', {}, el('tr', {},
      el('th', { scope: 'col', class: 'col-rank' }, 'Rank'),
      el('th', { scope: 'col' }, 'Participant'),
      el('th', { scope: 'col', class: 'col-bar' }, el('span', { class: 'visually-hidden' }, 'Score bar')),
      el('th', { scope: 'col', class: 'col-score' }, 'Score'))),
    el('tbody', {}, ...board.entries.map((e) =>
      el('tr', { class: e.rank <= 3 ? `is-top is-${e.rank}` : '' },
        el('td', { class: 'col-rank' }, String(e.rank)),
        el('td', {}, el('a', { class: 'who', href: `https://github.com/${encodeURIComponent(e.github_login)}`, target: '_blank', rel: 'noopener' },
          avatar(e.github_login), el('span', {}, e.github_login))),
        el('td', { class: 'col-bar', 'aria-hidden': 'true' }, el('span', { class: 'bar' }, el('span', { style: `width:${clamp(e.score)}%` }))),
        el('td', { class: 'col-score' }, String(e.score))))));
}

export function renderLeaderboard(
  host: HTMLElement, weekTabs: HTMLElement, streamTabs: HTMLElement,
  boards: WeekBoard[] | null, emptyMessage: string,
) {
  weekTabs.replaceChildren();
  streamTabs.replaceChildren();
  if (!boards || !boards.length) {
    host.replaceChildren(el('div', { class: 'board-empty' },
      el('p', { class: 'board-empty-title' }, boards ? 'No leaderboard yet' : 'The leaderboard couldn’t be loaded'),
      el('p', {}, boards ? emptyMessage : 'Refresh the page to try again. Your submissions and scores are not affected.')));
    return;
  }
  let week = boards[0];
  let streamId = '';
  const show = () => {
    const board = week.streams.find((s) => s.stream_id === streamId) || week.streams[0];
    if (!board) return;
    const body = el('div', { class: 'board-view', id: 'board-view', role: 'tabpanel' },
      table(board),
      el('p', { class: 'board-meta' }, `Week ${week.week}, ${board.display_name}.${week.published_at ? ` Published ${fmtIST(week.published_at)}.` : ''}`));
    host.replaceChildren(body);
    revealOnView(body);
  };
  tabs(weekTabs, boards.map((b) => ({ key: String(b.week), label: `Week ${b.week}` })), String(week.week), (k) => {
    week = boards.find((b) => String(b.week) === k) || boards[0];
    tabs(streamTabs, week.streams.map((s) => ({ key: s.stream_id, label: s.display_name })), streamId, (s) => {
      streamId = s;
      show();
    }, 'board-view');
  }, 'board-view');
  streamTabs.hidden = boards.every((b) => b.streams.length < 2);
}

/** Score bars grow once, the first time the board scrolls into view. */
let revealed = false;
function revealOnView(node: HTMLElement) {
  if (revealed || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    node.classList.add('is-in');
    return;
  }
  node.classList.add('will-reveal');
  new IntersectionObserver((entries, obs) => {
    if (!entries[0].isIntersecting) return;
    obs.disconnect();
    revealed = true;
    requestAnimationFrame(() => node.classList.add('is-in'));
  }, { threshold: 0.2 }).observe(node);
}
