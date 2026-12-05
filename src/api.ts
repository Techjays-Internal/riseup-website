import type { Week } from './content';

export interface Entry { rank: number; github_login: string; framework: string }
export interface StreamBoard { stream_id: string; display_name: string; entries: Entry[] }
export interface WeekBoard { week: number; published_at: string; streams: StreamBoard[] }

export interface SiteData {
  server_time: string;
  min_script_version: string;
  weeks: Week[];
  streams: { stream_id: string; display_name: string }[];
  downloads: Partial<Record<'all' | 'macos' | 'windows' | 'linux_x64' | 'linux_arm64', string>>;
  leaderboards: WeekBoard[];
}

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.trim() || '';

/** Fetches the public site payload from the Apps Script web app. Null when not configured or unreachable. */
export async function loadSite(): Promise<SiteData | null> {
  if (!/^https?:\/\//.test(API_URL)) return null;
  const url = API_URL + (API_URL.includes('?') ? '&' : '?') + 'action=site';
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    const res = await fetch(url, { signal: ctrl.signal, redirect: 'follow' });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || data.ok !== true || !Array.isArray(data.weeks)) return null;
    return {
      server_time: String(data.server_time || ''),
      min_script_version: String(data.min_script_version || ''),
      weeks: data.weeks,
      streams: Array.isArray(data.streams) ? data.streams : [],
      downloads: data.downloads && typeof data.downloads === 'object' ? data.downloads : {},
      leaderboards: Array.isArray(data.leaderboards) ? data.leaderboards : [],
    };
  } catch {
    return null;
  }
}
