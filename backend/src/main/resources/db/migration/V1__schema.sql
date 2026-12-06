create table users (
 id bigint generated always as identity primary key,
 email varchar(254) not null unique check(email=lower(email)), password_hash text not null,
 role text not null default 'USER' check(role in ('USER','ADMIN')),
 nickname varchar(32), goal integer not null default 2 check(goal between 1 and 3),
 zone text not null default 'Asia/Seoul',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table categories(id bigint generated always as identity primary key, name varchar(40) unique not null, active boolean not null default true);
create table lessons(id bigint generated always as identity primary key, category_id bigint not null references categories);
create index lessons_category on lessons(category_id);
create table revisions(
 id bigint generated always as identity primary key, lesson_id bigint not null references lessons,
 version int not null check(version>0), unique(lesson_id,version),
 status text not null check(status in ('DRAFT','IN_REVIEW','PUBLISHED','ARCHIVED')),
 body jsonb not null check(jsonb_typeof(body)='object'),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create unique index one_public on revisions(lesson_id) where status='PUBLISHED';
create table attempts(
 id bigint generated always as identity primary key, user_id bigint not null references users on delete cascade,
 revision_id bigint not null references revisions, day date not null, answer varchar(300) not null,
 correct boolean not null, created_at timestamptz not null default now(), unique(user_id,day,revision_id)
);
create index personal_history on attempts(user_id,id desc);
create index attempted_revision on attempts(revision_id);
create table audit_log(id bigint generated always as identity primary key, actor bigint references users on delete set null,
 action text not null, target bigint not null, created_at timestamptz not null default now());
