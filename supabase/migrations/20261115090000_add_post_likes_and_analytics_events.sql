create table if not exists post_likes (
  slug text not null,
  voter_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (slug, voter_id)
);

alter table post_likes enable row level security;

create table if not exists page_view_events (
  id bigint generated always as identity primary key,
  page_key text not null,
  visitor_id uuid not null,
  created_at timestamptz not null default now()
);

create index if not exists page_view_events_created_at_idx on page_view_events(created_at desc);
create index if not exists page_view_events_page_key_created_at_idx on page_view_events(page_key, created_at desc);
alter table page_view_events enable row level security;
