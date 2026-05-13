export type User = { name: string; role: string; email: string };

const USERS = [
  { email:'dhiki@teamtrack.id',    password:'dhiki123',    name:'Dhiki Teguh',      role:'Social Media Research' },
  { email:'evan@teamtrack.id',     password:'evan123',     name:'Evan Helga',        role:'Engineer Development' },
  { email:'hernanda@teamtrack.id', password:'hernanda123', name:'Hernanda Ramon',    role:'Graphic Designer' },
  { email:'aditya@teamtrack.id',   password:'aditya123',   name:'Aditya',            role:'Copywriter' },
  { email:'rachmad@teamtrack.id',  password:'rachmad123',  name:'Rachmad',           role:'Pentester' },
  { email:'winadi@teamtrack.id',   password:'winadi123',   name:'Winadi',            role:'Administration' },
  { email:'admin@teamtrack.id',    password:'admin123',    name:'Admin',             role:'Admin' },
];

export const ALL_USERS = USERS;

export type Permission =
  | 'view_dashboard'
  | 'view_worklogs' | 'create_worklogs' | 'delete_worklogs' | 'edit_worklogs'
  | 'view_social'   | 'create_social'   | 'delete_social'
  | 'view_calendar' | 'create_calendar' | 'delete_calendar' | 'delete_own_calendar'
  | 'view_team'     | 'manage_team'
  | 'view_flags'    | 'create_flags'    | 'manage_flags'
  | 'export_pdf'    | 'share_calendar'  | 'backup_restore'
  | 'manage_users'  | 'manage_roles'
  | 'edit_own_profile';

const DEFAULT_ROLE_PERMISSIONS: Record<string, Permission[]> = {
  'Admin': [
    'view_dashboard',
    'view_worklogs','create_worklogs','delete_worklogs','edit_worklogs',
    'view_social','create_social','delete_social',
    'view_calendar','create_calendar','delete_calendar','delete_own_calendar',
    'view_team','manage_team',
    'view_flags','create_flags','manage_flags',
    'export_pdf','share_calendar','backup_restore',
    'manage_users','manage_roles','edit_own_profile',
  ],
  'Social Media Research': [
    'view_dashboard','view_worklogs','create_worklogs','edit_worklogs',
    'view_social','create_social',
    'view_calendar','create_calendar','delete_own_calendar',
    'view_team','view_flags','create_flags','export_pdf','edit_own_profile',
  ],
  'Engineer Development': [
    'view_dashboard','view_worklogs','create_worklogs','edit_worklogs',
    'view_social',
    'view_calendar','create_calendar','delete_own_calendar',
    'view_team','view_flags','create_flags','export_pdf','edit_own_profile',
  ],
  'Graphic Designer': [
    'view_dashboard','view_worklogs','create_worklogs','edit_worklogs',
    'view_social','create_social',
    'view_calendar','create_calendar','delete_own_calendar',
    'view_team','view_flags','create_flags','edit_own_profile',
  ],
  'Copywriter': [
    'view_dashboard','view_worklogs','create_worklogs','edit_worklogs',
    'view_social','create_social',
    'view_calendar','create_calendar','delete_own_calendar',
    'view_team','view_flags','create_flags','edit_own_profile',
  ],
  'Pentester': [
    'view_dashboard','view_worklogs','create_worklogs','edit_worklogs',
    'view_social',
    'view_calendar','create_calendar','delete_own_calendar',
    'view_team','view_flags','create_flags','export_pdf','edit_own_profile',
  ],
  'Administration': [
    'view_dashboard','view_worklogs','create_worklogs','edit_worklogs',
    'view_social','create_social',
    'view_calendar','create_calendar','delete_calendar','delete_own_calendar',
    'view_team','manage_team',
    'view_flags','create_flags','manage_flags',
    'export_pdf','backup_restore','edit_own_profile',
  ],
};

function isClient() { return typeof window !== 'undefined'; }

// Dynamic role permissions (admin can override)
function getRolePermissions(): Record<string, Permission[]> {
  if (!isClient()) return DEFAULT_ROLE_PERMISSIONS;
  try {
    const saved = localStorage.getItem('tt_role_permissions');
    return saved ? JSON.parse(saved) : DEFAULT_ROLE_PERMISSIONS;
  } catch { return DEFAULT_ROLE_PERMISSIONS; }
}

export function saveRolePermissions(perms: Record<string, Permission[]>) {
  if (isClient()) localStorage.setItem('tt_role_permissions', JSON.stringify(perms));
}

export function getAllRolePermissions(): Record<string, Permission[]> {
  return getRolePermissions();
}

export function resetRolePermissions() {
  if (isClient()) localStorage.removeItem('tt_role_permissions');
}

export function can(permission: Permission, role?: string): boolean {
  const r = role || getUser()?.role || '';
  return (getRolePermissions()[r] || []).includes(permission);
}

export const ALL_PERMISSIONS: Permission[] = [
  'view_dashboard',
  'view_worklogs','create_worklogs','edit_worklogs','delete_worklogs',
  'view_social','create_social','delete_social',
  'view_calendar','create_calendar','delete_calendar','delete_own_calendar',
  'view_team','manage_team',
  'view_flags','create_flags','manage_flags',
  'export_pdf','share_calendar','backup_restore',
  'manage_users','manage_roles','edit_own_profile',
];

export const PERMISSION_LABELS: Record<Permission, string> = {
  'view_dashboard':      'Lihat Dashboard',
  'view_worklogs':       'Lihat Catatan Kerja',
  'create_worklogs':     'Tambah Catatan Kerja',
  'edit_worklogs':       'Edit Catatan Kerja',
  'delete_worklogs':     'Hapus Catatan Kerja',
  'view_social':         'Lihat Insight Sosmed',
  'create_social':       'Tambah Laporan Sosmed',
  'delete_social':       'Hapus Laporan Sosmed',
  'view_calendar':       'Lihat Kalender',
  'create_calendar':     'Tambah Event Kalender',
  'delete_calendar':     'Hapus Event Apapun',
  'delete_own_calendar': 'Hapus Event Sendiri',
  'view_team':           'Lihat Tim',
  'manage_team':         'Kelola Anggota Tim',
  'view_flags':          'Lihat Flag/Issue',
  'create_flags':        'Buat Flag/Issue',
  'manage_flags':        'Kelola Semua Flag',
  'export_pdf':          'Export PDF',
  'share_calendar':      'Share Link Kalender',
  'backup_restore':      'Backup & Restore',
  'manage_users':        'Kelola User',
  'manage_roles':        'Kelola Hak Akses',
  'edit_own_profile':    'Edit Profil Sendiri',
};

export const ALL_ROLES = Object.keys(DEFAULT_ROLE_PERMISSIONS);

// Auth
export function login(email: string, password: string): User | null {
  if (isClient()) {
    const raw = localStorage.getItem('tt_login_attempts');
    const data = raw ? JSON.parse(raw) : { count:0, ts:Date.now() };
    if (Date.now() - data.ts > 15*60*1000) { data.count=0; data.ts=Date.now(); }
    if (data.count >= 10) return null;
    data.count++;
    localStorage.setItem('tt_login_attempts', JSON.stringify(data));
  }
  const user = USERS.find(u => u.email === email && u.password === password);
  if (!user) return null;
  if (isClient()) localStorage.removeItem('tt_login_attempts');
  const userData: User = { name:user.name, role:user.role, email:user.email };
  if (isClient()) localStorage.setItem('tt_auth', JSON.stringify(userData));
  return userData;
}

export function logout() { if (isClient()) localStorage.removeItem('tt_auth'); }

export function getUser(): User | null {
  if (!isClient()) return null;
  try { const v=localStorage.getItem('tt_auth'); return v?JSON.parse(v):null; } catch { return null; }
}

export function isLoggedIn(): boolean { return getUser() !== null; }

// Share tokens
const TOKEN_PREFIX = 'ttcal_v1_';
const REVOKED_KEY = 'tt_revoked_tokens';

export type ShareToken = { token:string; createdAt:string; active:boolean; label:string };

export function getShareTokens(): ShareToken[] {
  if (!isClient()) return [];
  try { const v=localStorage.getItem('tt_share_tokens'); return v?JSON.parse(v):[]; } catch { return []; }
}

export function createShareToken(label: string): ShareToken {
  const payload = btoa(JSON.stringify({ v:1, ts:Date.now(), label:label.slice(0,50), rand:Math.random().toString(36).slice(2,10) }))
    .replace(/[=+/]/g, c=>({'=':'','+':'-','/':'_'}[c]||c));
  const token: ShareToken = { token: TOKEN_PREFIX+payload, createdAt:new Date().toISOString(), active:true, label };
  const tokens = getShareTokens();
  tokens.push(token);
  if (isClient()) localStorage.setItem('tt_share_tokens', JSON.stringify(tokens));
  return token;
}

export function revokeShareToken(t: string) {
  const tokens = getShareTokens().map(x=>x.token===t?{...x,active:false}:x);
  if (isClient()) {
    localStorage.setItem('tt_share_tokens', JSON.stringify(tokens));
    const rev: string[] = JSON.parse(localStorage.getItem(REVOKED_KEY)||'[]');
    if (!rev.includes(t)) rev.push(t);
    localStorage.setItem(REVOKED_KEY, JSON.stringify(rev));
  }
}

export function reactivateShareToken(t: string) {
  const tokens = getShareTokens().map(x=>x.token===t?{...x,active:true}:x);
  if (isClient()) {
    localStorage.setItem('tt_share_tokens', JSON.stringify(tokens));
    const rev: string[] = JSON.parse(localStorage.getItem(REVOKED_KEY)||'[]');
    localStorage.setItem(REVOKED_KEY, JSON.stringify(rev.filter(r=>r!==t)));
  }
}

export function deleteShareToken(t: string) {
  revokeShareToken(t);
  const tokens = getShareTokens().filter(x=>x.token!==t);
  if (isClient()) localStorage.setItem('tt_share_tokens', JSON.stringify(tokens));
}

export function isValidToken(t: string): boolean {
  if (!t||!t.startsWith(TOKEN_PREFIX)) return false;
  if (isClient()) {
    try { const rev:string[]=JSON.parse(localStorage.getItem(REVOKED_KEY)||'[]'); if(rev.includes(t)) return false; } catch {}
  }
  try {
    const payload = t.slice(TOKEN_PREFIX.length).replace(/-/g,'+').replace(/_/g,'/');
    const padded = payload+'=='.slice(0,(4-payload.length%4)%4);
    const data = JSON.parse(atob(padded));
    return !!(data.v&&data.ts&&data.rand);
  } catch { return false; }
}
