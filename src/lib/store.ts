// store.ts — Hybrid storage: Supabase (realtime) + localStorage (fallback/offline)

import { dbGetAll, dbUpsert, dbDelete, isSupabaseConfigured } from './db';

// ── Types ──────────────────────────────────────────────────────
export type WorkLog = {
  id: string; date: string; member: string; task: string;
  project: string; platform?: string; hours: number;
  status: 'done'|'progress'|'blocked'; notes?: string;
  imageUrl?: string; createdAt: string; updatedAt?: string;
};
export type SocialReport = {
  id: string; date: string;
  platform: 'Instagram'|'TikTok'|'Twitter'|'LinkedIn'|'YouTube'|'Facebook';
  contentTitle: string;
  contentType: 'Post'|'Story'|'Reel'|'Video'|'Thread'|'Article';
  reach: number; impressions: number; engagement: number;
  likes: number; comments: number; shares: number; saves: number;
  clicks: number; followers: number; notes?: string; imageUrl?: string;
  createdAt: string;
};
export type TeamMember = {
  id: string; name: string; role: string; avatar: string;
  bio?: string; profileImage?: string; email?: string;
};
export type EventType = 'content'|'activity'|'reminder';
export type CalendarEvent = {
  id: string; date: string; title: string; type: EventType;
  time?: string; platform?: string; member?: string;
  description?: string; color?: string; createdAt: string;
};
export type FlagPriority = 'low'|'medium'|'high'|'critical';
export type FlagStatus   = 'open'|'in_progress'|'resolved'|'closed';
export type FlagType     = 'event'|'issue'|'bug'|'feature'|'campaign';
export type FlagComment  = { id: string; author: string; content: string; imageUrl?: string; createdAt: string };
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
  try { localStorage.setItem(key, JSON.stringify(v)); } catch {}
}
export function genId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ── Seed data ──────────────────────────────────────────────────
const SEED_MEMBERS: TeamMember[] = [
  { id:'1', name:'Dhiki Teguh',    role:'Social Media Research', avatar:'DT' },
  { id:'2', name:'Evan Helga',     role:'Engineer Development',  avatar:'EH' },
  { id:'3', name:'Hernanda Ramon', role:'Graphic Designer',      avatar:'HR' },
  { id:'4', name:'Aditya',         role:'Copywriter',            avatar:'AD' },
  { id:'5', name:'Rachmad',        role:'Pentester',             avatar:'RC' },
  { id:'6', name:'Winadi',         role:'Administration',        avatar:'WN' },
];
const SEED_WORKLOGS: WorkLog[] = [
  { id:'w1', date:'2026-05-10', member:'Dhiki Teguh',    task:'Content planning Q2',       project:'Campaign Mei',   platform:'Instagram', hours:4, status:'done',    notes:'Sudah approve', createdAt:'2026-05-10T09:00:00' },
  { id:'w2', date:'2026-05-10', member:'Evan Helga',     task:'Setup deployment pipeline', project:'Infrastructure',              hours:6, status:'done',    createdAt:'2026-05-10T10:00:00' },
  { id:'w3', date:'2026-05-11', member:'Hernanda Ramon', task:'Desain feed grid Instagram', project:'Brand Refresh',  platform:'Instagram', hours:5, status:'progress', createdAt:'2026-05-11T08:30:00' },
  { id:'w4', date:'2026-05-11', member:'Aditya',         task:'Penulisan caption 10 post',  project:'Campaign Mei',              hours:3, status:'done',    createdAt:'2026-05-11T09:00:00' },
  { id:'w5', date:'2026-05-12', member:'Winadi',         task:'Laporan insight April',      project:'Analytics',                 hours:4, status:'progress', createdAt:'2026-05-12T08:00:00' },
  { id:'w6', date:'2026-05-12', member:'Rachmad',        task:'Vulnerability assessment',   project:'Security Audit',            hours:5, status:'done',    createdAt:'2026-05-12T13:00:00' },
];
const SEED_SOCIAL: SocialReport[] = [
  { id:'s1', date:'2026-05-01', platform:'Instagram', contentTitle:'Opening Campaign Mei', contentType:'Post',  reach:45200, impressions:62100, engagement:4.8, likes:1820, comments:234, shares:89,  saves:412, clicks:1240, followers:52400, createdAt:'2026-05-01T12:00:00' },
  { id:'s2', date:'2026-05-03', platform:'TikTok',    contentTitle:'BTS Tim Kreatif',      contentType:'Video', reach:124000,impressions:198000,engagement:8.2, likes:9800, comments:670, shares:2100,saves:0,   clicks:3200, followers:38900, createdAt:'2026-05-03T12:00:00' },
  { id:'s3', date:'2026-05-05', platform:'Instagram', contentTitle:'Tips Digital 2026',    contentType:'Reel',  reach:28700, impressions:41200, engagement:5.6, likes:1420, comments:98,  shares:45,  saves:230, clicks:780,  followers:52650, createdAt:'2026-05-05T12:00:00' },
];
const SEED_EVENTS: CalendarEvent[] = [
  { id:'e1', date:'2026-05-14', title:'Review Laporan April',   type:'activity', time:'10:00', member:'Semua Tim',  description:'Presentasi laporan ke klien', color:'#2dc653', createdAt:'2026-05-01T00:00:00' },
  { id:'e2', date:'2026-05-16', title:'Bayar Iklan Meta',       type:'reminder', time:'09:00', description:'Perpanjang budget iklan', color:'#ff6b35', createdAt:'2026-05-01T00:00:00' },
  { id:'e3', date:'2026-05-19', title:'Thread Twitter Campaign', type:'content',  time:'12:00', platform:'Twitter', member:'Aditya', description:'Thread edukasi', color:'#1da1f2', createdAt:'2026-05-01T00:00:00' },
  { id:'e4', date:'2026-05-21', title:'Sprint Planning Tim',    type:'activity', time:'09:00', member:'Semua Tim',  description:'Planning 2 minggu', color:'#7b2fff', createdAt:'2026-05-01T00:00:00' },
];
const SEED_FLAGS: Flag[] = [
  { id:'f1', title:'Website Down 502', type:'issue', priority:'critical', status:'in_progress', description:'Error 502 sejak pukul 09.00. Perlu investigasi.', assignees:['Evan Helga','Rachmad'], reporter:'Winadi', dueDate:'2026-05-14', tags:['urgent','server'], comments:[{id:'c1',author:'Evan Helga',content:'Server memori penuh, sedang clear cache.',createdAt:'2026-05-13T10:15:00'}], imageUrl:'', relatedDate:'2026-05-13', createdAt:'2026-05-13T09:30:00', updatedAt:'2026-05-13T10:45:00' },
  { id:'f2', title:'Campaign Lebaran — Reel Batch 2', type:'campaign', priority:'high', status:'open', description:'Produksi 5 Reel untuk campaign batch 2. Deadline akhir bulan.', assignees:['Dhiki Teguh','Hernanda Ramon'], reporter:'Dhiki Teguh', dueDate:'2026-05-28', tags:['campaign','konten'], comments:[], imageUrl:'', relatedDate:'2026-05-28', createdAt:'2026-05-12T13:00:00', updatedAt:'2026-05-12T13:00:00' },
];

function initLS() {
  if (!isClient()) return;
  if (!localStorage.getItem('tt_initialized')) {
    lsSet('tt_members',  SEED_MEMBERS);
    lsSet('tt_worklogs', SEED_WORKLOGS);
    lsSet('tt_social',   SEED_SOCIAL);
    lsSet('tt_events',   SEED_EVENTS);
    lsSet('tt_flags',    SEED_FLAGS);
    lsSet('tt_initialized', true);
  }
}

// ── HYBRID API (Supabase preferred, localStorage fallback) ─────
// READ — async (for Supabase) and sync (localStorage)
export function getWorkLogs():   WorkLog[]        { initLS(); return lsGet('tt_worklogs', SEED_WORKLOGS); }
export function getSocialReports(): SocialReport[] { initLS(); return lsGet('tt_social',   SEED_SOCIAL);   }
export function getCalendarEvents(): CalendarEvent[] { initLS(); return lsGet('tt_events',  SEED_EVENTS);  }
export function getMembers():    TeamMember[]      { initLS(); return lsGet('tt_members',   SEED_MEMBERS);  }
export function getFlags():      Flag[]            { initLS(); return lsGet('tt_flags',     SEED_FLAGS);    }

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
      dbGetAll<Record<string,unknown>>('worklogs'),
      dbGetAll<Record<string,unknown>>('social_reports'),
      dbGetAll<Record<string,unknown>>('calendar_events'),
      dbGetAll<Record<string,unknown>>('members'),
      dbGetAll<Record<string,unknown>>('flags'),
    ]);
    if (wl) {
      const mapped: WorkLog[] = wl.map(r => ({
        id: r.id as string, date: r.date as string, member: r.member as string,
        task: r.task as string, project: r.project as string,
        platform: r.platform as string|undefined, hours: r.hours as number,
        status: r.status as WorkLog['status'], notes: r.notes as string|undefined,
        imageUrl: r.image_url as string|undefined,
        createdAt: r.created_at as string, updatedAt: r.updated_at as string|undefined,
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
        notes: r.notes as string|undefined, imageUrl: r.image_url as string|undefined,
        createdAt: r.created_at as string,
      }));
      lsSet('tt_social', mapped);
    }
    if (ce) {
      const mapped: CalendarEvent[] = ce.map(r => ({
        id: r.id as string, date: r.date as string, title: r.title as string,
        type: r.type as EventType, time: r.time as string|undefined,
        platform: r.platform as string|undefined, member: r.member as string|undefined,
        description: r.description as string|undefined, color: r.color as string|undefined,
        createdAt: r.created_at as string,
      }));
      lsSet('tt_events', mapped);
    }
    if (mb) {
      const mapped: TeamMember[] = mb.map(r => ({
        id: r.id as string, name: r.name as string, role: r.role as string,
        avatar: r.avatar as string, bio: r.bio as string|undefined,
        profileImage: r.profile_image as string|undefined, email: r.email as string|undefined,
      }));
      lsSet('tt_members', mapped);
    }
    if (fl) {
      const mapped: Flag[] = fl.map(r => ({
        id: r.id as string, title: r.title as string, description: r.description as string,
        type: r.type as FlagType, priority: r.priority as FlagPriority, status: r.status as FlagStatus,
        assignees: r.assignees as string[], reporter: r.reporter as string,
        dueDate: r.due_date as string|undefined, imageUrl: r.image_url as string|undefined,
        comments: r.comments as FlagComment[], tags: r.tags as string[],
        relatedDate: r.related_date as string|undefined,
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
    version:'1.2', exportedAt: new Date().toISOString(),
    members: getMembers(), worklogs: getWorkLogs(),
    social: getSocialReports(), events: getCalendarEvents(), flags: getFlags(),
    shareTokens: isClient() ? (() => { try { return JSON.parse(localStorage.getItem('tt_share_tokens')||'[]'); } catch { return []; } })() : [],
    users_snapshot: usersSnap,
  };
}
export function importBackup(data: BackupData): { ok: boolean; message: string } {
  try {
    if (!data.version || !data.exportedAt) return { ok:false, message:'File tidak valid.' };
    if (data.members)   lsSet('tt_members',  data.members);
    if (data.worklogs)  lsSet('tt_worklogs', data.worklogs);
    if (data.social)    lsSet('tt_social',   data.social);
    if (data.events)    lsSet('tt_events',   data.events);
    if (data.flags)     lsSet('tt_flags',    data.flags);
    if (data.shareTokens && isClient()) localStorage.setItem('tt_share_tokens', JSON.stringify(data.shareTokens));
    return { ok:true, message:`Berhasil restore dari ${data.exportedAt.slice(0,10)}.` };
  } catch(e) { return { ok:false, message:`Gagal: ${String(e)}` }; }
}
