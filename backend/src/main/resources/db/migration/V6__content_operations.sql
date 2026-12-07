create table tags (
 id bigint generated always as identity primary key,
 name varchar(40) not null check(length(btrim(name)) > 0)
);
create unique index tag_name on tags(lower(name));

create table revision_tags (
 revision_id bigint not null references revisions,
 tag_id bigint not null references tags,
 primary key(revision_id,tag_id)
);
create index tagged_revisions on revision_tags(tag_id,revision_id);

create table revision_reviews (
 revision_id bigint primary key references revisions,
 reviewer_id bigint references users on delete set null,
 reviewed_at timestamptz not null default now()
);

create table content_reports (
 id bigint generated always as identity primary key,
 revision_id bigint not null references revisions,
 reporter_id bigint references users on delete set null,
 reason varchar(500) not null check(length(btrim(reason)) > 0),
 created_at timestamptz not null default now(),
 resolver_id bigint references users on delete set null,
 resolved_at timestamptz,
 unique(reporter_id,revision_id)
);
create index open_content_reports on content_reports(id desc) where resolved_at is null;
create index revision_title_lookup on revisions(lower(btrim(body->>'title')),lesson_id);
