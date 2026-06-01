// store.ts — Hybrid storage: Supabase (realtime) + localStorage (fallback/offline)

import { dbGetAll, dbUpsert, dbDelete, isSupabaseConfigured } from './db';

// ── Types ──────────────────────────────────────────────────────
export type WorkLog = {
  id: string; date: string; member: string; task: string;
  project: string; platform?: string; hours: number;
  status: 'done' | 'progress' | 'blocked'; notes?: string;
  imageUrl?: string; createdAt: string; updatedAt?: string;
};
export type SocialReport = {
  id: string; date: string;
  platform: 'Instagram' | 'TikTok' | 'Twitter' | 'LinkedIn' | 'YouTube' | 'Facebook';
  contentTitle: string;
  contentType: 'Post' | 'Story' | 'Reel' | 'Video' | 'Thread' | 'Article';
  reach: number; impressions: number; engagement: number;
  likes: number; comments: number; shares: number; saves: number;
  clicks: number; followers: number; notes?: string; imageUrl?: string;
  createdAt: string;
};
export type TeamMember = {
  id: string; name: string; role: string; avatar: string;
  bio?: string; profileImage?: string; email?: string;
};
export type EventType = 'content' | 'activity' | 'reminder';
export type CalendarEvent = {
  id: string; date: string; title: string; type: EventType;
  time?: string; platform?: string; member?: string;
  description?: string; color?: string; createdAt: string;
};
export type FlagPriority = 'low' | 'medium' | 'high' | 'critical';
export type FlagStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type FlagType = 'event' | 'issue' | 'bug' | 'feature' | 'campaign';
export type FlagComment = { id: string; author: string; content: string; imageUrl?: string; createdAt: string };
export type Flag = {
  id: string; title: string; description: string; type: FlagType;
  priority: FlagPriority; status: FlagStatus; assignees: string[];
  reporter: string; dueDate?: string; imageUrl?: string;
  comments: FlagComment[]; tags: string[]; relatedDate?: string;
  createdAt: string; updatedAt: string;
};
export type BackupData = {
  version: string; exportedAt: string;
  members: TeamMember[]; worklogs: WorkLog[]; social: SocialReport[];
  events: CalendarEvent[]; flags: Flag[]; shareTokens: unknown[];
  users_snapshot?: { name: string; email: string; role: string }[];
};

// ── Helpers ────────────────────────────────────────────────────
function isClient() { return typeof window !== 'undefined'; }
function lsGet<T>(key: string, fallback: T): T {
  if (!isClient()) return fallback;
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function lsSet(key: string, v: unknown) {
  if (!isClient()) return;
  try { localStorage.setItem(key, JSON.stringify(v)); } catch { }
}
export function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function initLS() {
  if (!isClient()) return;
  if (!localStorage.getItem('tt_initialized')) {
    lsSet('tt_members', []);
    lsSet('tt_worklogs', []);
    lsSet('tt_social', []);
    lsSet('tt_events', []);
    lsSet('tt_flags', []);
    lsSet('tt_initialized', true);
  }
}

// ── HYBRID API (Supabase preferred, localStorage fallback) ─────
// READ — async (for Supabase) and sync (localStorage)
export function getWorkLogs(): WorkLog[] { initLS(); return lsGet('tt_worklogs', []); }
export function getSocialReports(): SocialReport[] { initLS(); return lsGet('tt_social', []); }
export function getCalendarEvents(): CalendarEvent[] { initLS(); return lsGet('tt_events', []); }
export function getMembers(): TeamMember[] { initLS(); return lsGet('tt_members', []); }
export function getFlags(): Flag[] { initLS(); return lsGet('tt_flags', []); }

// WRITE — writes to localStorage always, ALSO writes to Supabase if configured
// This means every write = localStorage updated for local tab,
// AND Supabase updated so other users pulling from Supabase get fresh data.

export function saveWorkLog(log: WorkLog) {
  const list = getWorkLogs();
  const i = list.findIndex(x => x.id === log.id);
  const updated = { ...log, updatedAt: new Date().toISOString() };
  if (i >= 0) list[i] = updated; else list.push(updated);
  lsSet('tt_worklogs', list);
  if (isSupabaseConfigured()) {
    // Map camelCase to snake_case for Supabase
    dbUpsert('worklogs', {
      id: updated.id, date: updated.date, member: updated.member,
      task: updated.task, project: updated.project, platform: updated.platform || null,
      hours: updated.hours, status: updated.status, notes: updated.notes || null,
      image_url: updated.imageUrl || null,
      created_at: updated.createdAt, updated_at: updated.updatedAt,
    });
  }
}

export function deleteWorkLog(id: string) {
  lsSet('tt_worklogs', getWorkLogs().filter(l => l.id !== id));
  if (isSupabaseConfigured()) dbDelete('worklogs', id);
}

export function saveSocialReport(r: SocialReport) {
  const list = getSocialReports();
  const i = list.findIndex(x => x.id === r.id);
  if (i >= 0) list[i] = r; else list.push(r);
  lsSet('tt_social', list);
  if (isSupabaseConfigured()) {
    dbUpsert('social_reports', {
      id: r.id, date: r.date, platform: r.platform,
      content_title: r.contentTitle, content_type: r.contentType,
      reach: r.reach, impressions: r.impressions, engagement: r.engagement,
      likes: r.likes, comments: r.comments, shares: r.shares,
      saves: r.saves, clicks: r.clicks, followers: r.followers,
      notes: r.notes || null, image_url: r.imageUrl || null,
      created_at: r.createdAt,
    });
  }
}

export function deleteSocialReport(id: string) {
  lsSet('tt_social', getSocialReports().filter(r => r.id !== id));
  if (isSupabaseConfigured()) dbDelete('social_reports', id);
}

export function saveCalendarEvent(ev: CalendarEvent) {
  const list = getCalendarEvents();
  const i = list.findIndex(x => x.id === ev.id);
  if (i >= 0) list[i] = ev; else list.push(ev);
  lsSet('tt_events', list);
  if (isSupabaseConfigured()) {
    dbUpsert('calendar_events', {
      id: ev.id, date: ev.date, title: ev.title, type: ev.type,
      time: ev.time || null, platform: ev.platform || null,
      member: ev.member || null, description: ev.description || null,
      color: ev.color || null, created_at: ev.createdAt,
    });
  }
}

export function deleteCalendarEvent(id: string) {
  lsSet('tt_events', getCalendarEvents().filter(e => e.id !== id));
  if (isSupabaseConfigured()) dbDelete('calendar_events', id);
}

export function saveMember(m: TeamMember) {
  const list = getMembers();
  const i = list.findIndex(x => x.id === m.id);
  if (i >= 0) list[i] = m; else list.push(m);
  lsSet('tt_members', list);
  if (isSupabaseConfigured()) {
    dbUpsert('members', {
      id: m.id, name: m.name, role: m.role, avatar: m.avatar,
      bio: m.bio || null, profile_image: m.profileImage || null, email: m.email || null,
    });
  }
}

export function deleteMember(id: string) {
  lsSet('tt_members', getMembers().filter(m => m.id !== id));
  if (isSupabaseConfigured()) dbDelete('members', id);
}

export function saveFlag(flag: Flag) {
  const list = getFlags();
  const i = list.findIndex(x => x.id === flag.id);
  const updated = { ...flag, updatedAt: new Date().toISOString() };
  if (i >= 0) list[i] = updated; else list.push(updated);
  lsSet('tt_flags', list);
  if (isSupabaseConfigured()) {
    dbUpsert('flags', {
      id: updated.id, title: updated.title, description: updated.description,
      type: updated.type, priority: updated.priority, status: updated.status,
      assignees: updated.assignees, reporter: updated.reporter,
      due_date: updated.dueDate || null, image_url: updated.imageUrl || null,
      comments: updated.comments, tags: updated.tags,
      related_date: updated.relatedDate || null,
      created_at: updated.createdAt, updated_at: updated.updatedAt,
    });
  }
}

export function deleteFlag(id: string) {
  lsSet('tt_flags', getFlags().filter(f => f.id !== id));
  if (isSupabaseConfigured()) dbDelete('flags', id);
}

export function addFlagComment(flagId: string, comment: FlagComment) {
  const list = getFlags();
  const flag = list.find(f => f.id === flagId);
  if (!flag) return;
  flag.comments.push(comment);
  flag.updatedAt = new Date().toISOString();
  lsSet('tt_flags', list);
  if (isSupabaseConfigured()) {
    dbUpsert('flags', {
      id: flag.id, title: flag.title, description: flag.description,
      type: flag.type, priority: flag.priority, status: flag.status,
      assignees: flag.assignees, reporter: flag.reporter,
      due_date: flag.dueDate || null, image_url: flag.imageUrl || null,
      comments: flag.comments, tags: flag.tags,
      created_at: flag.createdAt, updated_at: flag.updatedAt,
    });
  }
}

// ── Async fetch from Supabase (pull fresh data) ────────────────
// Used by useSync hook to pull latest from Supabase & update localStorage
export async function pullFromSupabase(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const [wl, sr, ce, mb, fl] = await Promise.all([
      dbGetAll<Record<string, unknown>>('worklogs'),
      dbGetAll<Record<string, unknown>>('social_reports'),
      dbGetAll<Record<string, unknown>>('calendar_events'),
      dbGetAll<Record<string, unknown>>('members'),
      dbGetAll<Record<string, unknown>>('flags'),
    ]);
    if (wl) {
      const mapped: WorkLog[] = wl.map(r => ({
        id: r.id as string, date: r.date as string, member: r.member as string,
        task: r.task as string, project: r.project as string,
        platform: r.platform as string | undefined, hours: r.hours as number,
        status: r.status as WorkLog['status'], notes: r.notes as string | undefined,
        imageUrl: r.image_url as string | undefined,
        createdAt: r.created_at as string, updatedAt: r.updated_at as string | undefined,
      }));
      lsSet('tt_worklogs', mapped);
    }
    if (sr) {
      const mapped: SocialReport[] = sr.map(r => ({
        id: r.id as string, date: r.date as string,
        platform: r.platform as SocialReport['platform'],
        contentTitle: r.content_title as string, contentType: r.content_type as SocialReport['contentType'],
        reach: r.reach as number, impressions: r.impressions as number, engagement: r.engagement as number,
        likes: r.likes as number, comments: r.comments as number, shares: r.shares as number,
        saves: r.saves as number, clicks: r.clicks as number, followers: r.followers as number,
        notes: r.notes as string | undefined, imageUrl: r.image_url as string | undefined,
        createdAt: r.created_at as string,
      }));
      lsSet('tt_social', mapped);
    }
    if (ce) {
      const mapped: CalendarEvent[] = ce.map(r => ({
        id: r.id as string, date: r.date as string, title: r.title as string,
        type: r.type as EventType, time: r.time as string | undefined,
        platform: r.platform as string | undefined, member: r.member as string | undefined,
        description: r.description as string | undefined, color: r.color as string | undefined,
        createdAt: r.created_at as string,
      }));
      lsSet('tt_events', mapped);
    }
    if (mb) {
      const mapped: TeamMember[] = mb.map(r => ({
        id: r.id as string, name: r.name as string, role: r.role as string,
        avatar: r.avatar as string, bio: r.bio as string | undefined,
        profileImage: r.profile_image as string | undefined, email: r.email as string | undefined,
      }));
      lsSet('tt_members', mapped);
    }
    if (fl) {
      const mapped: Flag[] = fl.map(r => ({
        id: r.id as string, title: r.title as string, description: r.description as string,
        type: r.type as FlagType, priority: r.priority as FlagPriority, status: r.status as FlagStatus,
        assignees: r.assignees as string[], reporter: r.reporter as string,
        dueDate: r.due_date as string | undefined, imageUrl: r.image_url as string | undefined,
        comments: r.comments as FlagComment[], tags: r.tags as string[],
        relatedDate: r.related_date as string | undefined,
        createdAt: r.created_at as string, updatedAt: r.updated_at as string,
      }));
      lsSet('tt_flags', mapped);
    }
    return true;
  } catch (e) {
    console.error('[pullFromSupabase]', e);
    return false;
  }
}

// Backup/restore
export function buildBackup(usersSnap: { name: string; email: string; role: string }[]): BackupData {
  return {
    version: '1.2', exportedAt: new Date().toISOString(),
    members: getMembers(), worklogs: getWorkLogs(),
    social: getSocialReports(), events: getCalendarEvents(), flags: getFlags(),
    shareTokens: isClient() ? (() => { try { return JSON.parse(localStorage.getItem('tt_share_tokens') || '[]'); } catch { return []; } })() : [],
    users_snapshot: usersSnap,
  };
}
export function importBackup(data: BackupData): { ok: boolean; message: string } {
  try {
    if (!data.version || !data.exportedAt) return { ok: false, message: 'File tidak valid.' };
    if (data.members) lsSet('tt_members', data.members);
    if (data.worklogs) lsSet('tt_worklogs', data.worklogs);
    if (data.social) lsSet('tt_social', data.social);
    if (data.events) lsSet('tt_events', data.events);
    if (data.flags) lsSet('tt_flags', data.flags);
    if (data.shareTokens && isClient()) localStorage.setItem('tt_share_tokens', JSON.stringify(data.shareTokens));
    return { ok: true, message: `Berhasil restore dari ${data.exportedAt.slice(0, 10)}.` };
  } catch (e) { return { ok: false, message: `Gagal: ${String(e)}` }; }
}
