alter table users add column email_verified_at timestamptz;
alter table users add column credential_version bigint not null default 0;

create table account_challenges (
 user_id bigint not null references users on delete cascade,
 purpose text not null check(purpose in ('VERIFY','RESET','ADMIN')),
 token_hash char(64) not null unique,
 session_ref char(64),
 issued_at timestamptz not null default now(),
 expires_at timestamptz not null,
 primary key(user_id,purpose),
 check((purpose='ADMIN')=(session_ref is not null))
);
create index challenge_expiry on account_challenges(expires_at);

alter table content_reports drop constraint content_reports_reporter_id_fkey;
alter table content_reports add constraint content_reports_reporter_id_fkey
 foreign key(reporter_id) references users on delete cascade;
