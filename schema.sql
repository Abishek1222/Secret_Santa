-- Secret Santa Database Schema
-- Run this in your Supabase SQL editor

-- Events table
create table if not exists events (
  id text primary key,
  title text not null,
  budget text,
  members text[] not null,
  pair jsonb,
  organizer_token text not null,
  drawn boolean not null default false,
  locked boolean not null default false,
  created_at timestamptz not null default now()
);

-- Claims table (who has picked their name)
create table if not exists claims (
  event_id text not null references events(id) on delete cascade,
  name text not null,
  token text not null unique,
  viewed boolean not null default false,
  primary key (event_id, name)
);

-- Assignments table (giver -> receiver, stored after draw)
create table if not exists assignments (
  event_id text not null references events(id) on delete cascade,
  giver text not null,
  receiver text not null,
  primary key (event_id, giver)
);

-- Enable Row Level Security on all tables
alter table events enable row level security;
alter table claims enable row level security;
alter table assignments enable row level security;

-- No policies = service role only access (service role bypasses RLS)
-- The browser never talks to Supabase directly
-- All access is via server-side API routes using the service role key

-- Index for faster lookups
create index if not exists idx_claims_token on claims(token);
create index if not exists idx_claims_event_id on claims(event_id);
create index if not exists idx_assignments_event_id on assignments(event_id);
create index if not exists idx_events_created_at on events(created_at);
