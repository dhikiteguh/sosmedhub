-- Tim Hore. CO — Supabase Database Schema
-- Jalankan SQL ini di Supabase SQL Editor setelah buat project

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Worklogs table
create table if not exists worklogs (
  id text primary key,
  date text not null,
  member text not null,
  task text not null,
  project text not null,
  platform text,
  hours numeric not null default 1,
  status text not null default 'done',
  notes text,
  image_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Social reports table  
create table if not exists social_reports (
  id text primary key,
  date text not null,
  platform text not null,
  content_title text not null,
  content_type text not null,
  reach integer default 0,
  impressions integer default 0,
  engagement numeric default 0,
  likes integer default 0,
  comments integer default 0,
  shares integer default 0,
  saves integer default 0,
  clicks integer default 0,
  followers integer default 0,
  notes text,
  image_url text,
  created_at timestamptz default now()
);

-- Calendar events table
create table if not exists calendar_events (
  id text primary key,
  date text not null,
  title text not null,
  type text not null,
  time text,
  platform text,
  member text,
  description text,
  color text,
  created_at timestamptz default now()
);

-- Members table
create table if not exists members (
  id text primary key,
  name text not null,
  role text not null,
  avatar text,
  bio text,
  profile_image text,
  email text
);

-- Flags table
create table if not exists flags (
  id text primary key,
  title text not null,
  description text,
  type text not null,
  priority text not null,
  status text not null,
  assignees jsonb default '[]',
  reporter text,
  due_date text,
  image_url text,
  comments jsonb default '[]',
  tags jsonb default '[]',
  related_date text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable Row Level Security (RLS) — allow all for anon (no auth required)
alter table worklogs enable row level security;
alter table social_reports enable row level security;
alter table calendar_events enable row level security;
alter table members enable row level security;
alter table flags enable row level security;

-- Allow all operations for everyone (kita sudah punya auth di frontend)
create policy "allow_all_worklogs" on worklogs for all using (true) with check (true);
create policy "allow_all_social" on social_reports for all using (true) with check (true);
create policy "allow_all_calendar" on calendar_events for all using (true) with check (true);
create policy "allow_all_members" on members for all using (true) with check (true);
create policy "allow_all_flags" on flags for all using (true) with check (true);

-- Enable real-time for all tables
alter publication supabase_realtime add table worklogs;
alter publication supabase_realtime add table social_reports;
alter publication supabase_realtime add table calendar_events;
alter publication supabase_realtime add table members;
alter publication supabase_realtime add table flags;
