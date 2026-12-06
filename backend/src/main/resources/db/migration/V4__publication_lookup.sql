-- Preserve publication history independently of audit-log retention.
alter table revisions add column published_at timestamptz;
update revisions r set published_at = coalesce(
 (select min(created_at) from audit_log where action='PUBLISHED' and target=r.id),
 r.created_at)
where r.status='PUBLISHED'
 or exists(select 1 from audit_log where action='PUBLISHED' and target=r.id)
 or (r.version=1 and not exists(select 1 from audit_log where action='DRAFT' and target=r.id));
alter table revisions add constraint published_has_timestamp
 check (status <> 'PUBLISHED' or published_at is not null);
create index published_versions on revisions(lesson_id,version) where published_at is not null;
