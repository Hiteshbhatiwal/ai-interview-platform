-- Run this script in the Supabase SQL Editor to initialize the database schema.

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Table: sessions
create table public.sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references auth.users not null,
  role text not null,
  overall_score numeric default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Table: answers
create table public.answers (
  id uuid primary key default uuid_generate_v4(),
  session_id uuid references public.sessions on delete cascade not null,
  question text not null,
  transcript text not null,
  text_score numeric default 0,
  vision_score numeric default 0,
  multimodal_score numeric default 0,
  feedback text default '',
  gesture_label text default 'idle',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Row Level Security (RLS) policies 
-- In a real app we'd strict down policies, here we allow anon/authenticated insert for demo purposes based on user_id context.
alter table public.sessions enable row level security;
alter table public.answers enable row level security;

create policy "Users can view their own sessions" on sessions for select using (auth.uid() = user_id);
create policy "Users can insert their own sessions" on sessions for insert with check (auth.uid() = user_id);

create policy "Users can view answers for their sessions" on answers for select using (
  session_id in (select id from sessions where user_id = auth.uid())
);
create policy "Users can insert answers for their sessions" on answers for insert with check (
  session_id in (select id from sessions where user_id = auth.uid())
);
