// Replays a representative bootcamp-submit session. Starts when scrolled into view.

type Line =
  | { k: 'cmd'; text: string }
  | { k: 'out'; text: string; cls?: string }
  | { k: 'wait'; text: string; ms: number; done: string; cls?: string };

const SCRIPT: Line[] = [
  { k: 'cmd', text: 'bootcamp-submit' },
  { k: 'out', text: '  ✓ Claude Code is installed and signed in', cls: 'ok' },
  { k: 'out', text: '  ✓ git can push to Techjays-Internal/RiseUp2027', cls: 'ok' },
  { k: 'out', text: '' },
  { k: 'out', text: '  GitHub   your-login' },
  { k: 'out', text: '  Stream   Engineering' },
  { k: 'out', text: '  Week     1 · closes Fri 4 Dec, 23:59 IST' },
  { k: 'out', text: '  Project  ~/projects/support-agent · 42 files' },
  { k: 'out', text: '' },
  { k: 'out', text: '  Submit now? Submitting is final. [y/N] y', cls: 'ask' },
  { k: 'wait', text: '  ⠋ Collecting your files', ms: 700, done: '  ✓ Collected 42 files', cls: 'ok' },
  { k: 'wait', text: '  ⠋ Pushing to Techjays-Internal/RiseUp2027', ms: 1100, done: '  ✓ Pushed 42 files to submissions/engineering/your-login/week-1', cls: 'ok' },
  { k: 'wait', text: '  ⠋ Registering your submission', ms: 700, done: '  ✓ Submitted. Week 1 is frozen.', cls: 'ok' },
  { k: 'wait', text: '  ⠋ Evaluating with Claude Code (keep this window open)…', ms: 2200, done: '  ✓ Evaluation finished in 4m12s.', cls: 'ok' },
  { k: 'out', text: '' },
  { k: 'out', text: '  Score: 71 / 100', cls: 'score' },
  { k: 'out', text: '  ✓ runs end to end                 15 / 15', cls: 'ok' },
  { k: 'out', text: '  ◐ framework choice explained        9 / 15', cls: 'part' },
  { k: 'out', text: '    To improve: name the alternative you rejected and why it', cls: 'dim' },
  { k: 'out', text: '                fits this product less well.', cls: 'dim' },
];

const SPIN = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function startTerminal(pre: HTMLElement, replay: HTMLButtonElement) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let run = 0;

  const add = (text: string, cls = '') => {
    const span = document.createElement('span');
    span.className = cls ? 'tl tl-' + cls : 'tl';
    span.textContent = text + '\n';
    pre.append(span);
    return span;
  };

  const play = async () => {
    const id = ++run;
    pre.textContent = '';
    if (reduce) {
      for (const l of SCRIPT) {
        if (l.k === 'cmd') add('$ ' + l.text, 'cmd');
        else if (l.k === 'out') add(l.text, l.cls);
        else add(l.done, l.cls);
      }
      return;
    }
    for (const l of SCRIPT) {
      if (id !== run) return;
      if (l.k === 'cmd') {
        const span = add('$ ', 'cmd');
        for (const ch of l.text) {
          await sleep(55 + Math.random() * 60);
          if (id !== run) return;
          span.textContent = span.textContent!.replace(/\n$/, '') + ch + '\n';
        }
        await sleep(450);
      } else if (l.k === 'out') {
        add(l.text, l.cls);
        await sleep(l.text ? 90 : 60);
      } else {
        const span = add(l.text, 'spin');
        const t0 = performance.now();
        let i = 0;
        while (performance.now() - t0 < l.ms) {
          await sleep(80);
          if (id !== run) return;
          span.textContent = l.text.replace('⠋', SPIN[++i % SPIN.length]) + '\n';
        }
        span.textContent = l.done + '\n';
        span.className = l.cls ? 'tl tl-' + l.cls : 'tl';
      }
      pre.scrollTop = pre.scrollHeight;
    }
  };

  let started = false;
  new IntersectionObserver((entries, obs) => {
    if (entries[0].isIntersecting && !started) {
      started = true;
      obs.disconnect();
      play();
    }
  }, { threshold: 0.4 }).observe(pre);
  replay.addEventListener('click', () => play());
}
