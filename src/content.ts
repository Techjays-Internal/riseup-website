// Static program content. Live values (week dates, open week, downloads, leaderboards)
// come from the Apps Script web app and override the schedule below when it answers.

export interface Week {
  number: number;
  opens_at: string;
  closes_at: string;
  active: boolean;
  /** Saturday show and tell, YYYY-MM-DD in IST. */
  show_and_tell?: string;
}

export interface Track {
  id: string;
  name: string;
  weeks: [string, string, string];
}

export const PROGRAM = {
  name: 'Rise Up 2027',
  org: 'Techjays',
  repo: 'Techjays-Internal/RiseUp2027',
};

/** Used until the live schedule loads, or if it can't be reached. */
export const DEFAULT_WEEKS: Week[] = [
  { number: 1, opens_at: '2026-11-30T03:30:00.000Z', closes_at: '2026-12-04T18:29:00.000Z', active: true, show_and_tell: '2026-12-05' },
  { number: 2, opens_at: '2026-12-07T03:30:00.000Z', closes_at: '2026-12-11T18:29:00.000Z', active: false, show_and_tell: '2026-12-12' },
  { number: 3, opens_at: '2026-12-14T03:30:00.000Z', closes_at: '2026-12-18T18:29:00.000Z', active: false, show_and_tell: '2026-12-19' },
];


export const TRACKS: Track[] = [
  { id: 'engineering', name: 'Engineering', weeks: ['Agent frameworks', 'The agent harness', 'Evals'] },
  { id: 'qa', name: 'QA', weeks: ['AI-driven test automation', 'Evals for AI agents and the go-live sign-off', 'Responsible AI and security testing'] },
  { id: 'devops', name: 'DevOps', weeks: ['Context-aware infrastructure delivery', 'LLMOps: open models on our own infrastructure', 'AgenticOps: AI-assisted operations'] },
  { id: 'product-design', name: 'Product & Design', weeks: ['The AI tools landscape and dataset creation', 'Acceptance criteria and evaluation strategy', 'Economics, metrics and dashboards'] },
  { id: 'project-management', name: 'Project Management', weeks: ['Unify: one standard set of reports for every project', 'Anticipate: spot risks and challenges early', 'Allocate: the right people on the right projects'] },
  { id: 'business', name: 'Business', weeks: ['Learn the tech well enough to sell it', 'Sell: pitch, demo and learn from every deal', 'Operate: run accounts from one system'] },
];

/** Download buttons, in display order. Shown only for links set in the Sheet's config tab. */
export const DOWNLOADS: { key: 'macos' | 'windows' | 'linux_x64' | 'linux_arm64'; label: string }[] = [
  { key: 'macos', label: 'macOS' },
  { key: 'windows', label: 'Windows' },
  { key: 'linux_x64', label: 'Linux x64' },
  { key: 'linux_arm64', label: 'Linux ARM64' },
];

export const FACTS = [
  { value: '3', label: 'weeks, 30 Nov to 19 Dec' },
  { value: '6', label: 'tracks, from Engineering to Business' },
  { value: 'Fri', label: 'one submission each, closing at 23:59 IST' },
  { value: 'Sat', label: 'show and tell and the leaderboard, every week' },
];

/** What happens when someone runs bootcamp-submit. A real sequence, so it's numbered. */
export const PIPELINE = [
  { title: 'Snapshot', body: 'Your project files as they are now, including uncommitted changes. Never your git history, .env files or anything in .gitignore.' },
  { title: 'Freeze', body: 'The snapshot goes to a submission branch that can’t be changed. One submission per person per week.' },
  { title: 'Evaluate', body: 'Claude Code checks your project against this week’s criteria on your own machine, and runs it where it can.' },
  { title: 'Score', body: 'Every point needs evidence. You see your score, the reason for each item and one thing to improve.' },
  { title: 'Review', body: 'Facilitators re-run the top submissions, settle close calls and add the lead’s review. The leaderboard is published on Saturday.' },
];

export const COMMANDS = [
  { cmd: 'bootcamp-submit', what: 'Submit the folder you’re in' },
  { cmd: 'bootcamp-submit status', what: 'See this week’s submission and feedback' },
  { cmd: 'bootcamp-submit rescore', what: 'Re-run an evaluation that was interrupted' },
];

export const FAQ = [
  {
    q: 'What gets submitted?',
    a: 'Your project files as they are now, including changes you haven’t committed. Never your git history, .env files, node_modules, virtualenvs, or anything in your .gitignore.',
  },
  {
    q: 'Can I submit twice?',
    a: 'No. You get one submission per week, and it is frozen once it’s pushed. If something went wrong, ask a facilitator for a reset.',
  },
  {
    q: 'Does a bigger project score higher?',
    a: 'No. Scoring rewards the right fit for the problem. Extra frameworks, layers or files that your product doesn’t need earn nothing, and every point needs evidence from your code or from running it.',
  },
  {
    q: 'How is the leaderboard decided?',
    a: 'Facilitators re-run the top submissions several times, compare close calls side by side, and add the lead’s review. A week’s leaderboard is published here on Saturday, once that review is approved.',
  },
  {
    q: 'The evaluation was interrupted. Is my submission lost?',
    a: 'No. Your code was already submitted. Run bootcamp-submit rescore on the same computer to evaluate it again.',
  },
];
