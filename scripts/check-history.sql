-- Run against stackup_e2e only. The temporary copy includes the same indexes.
begin;
set local statement_timeout = '30s';
create temporary table sample_attempts (like public.attempts including all) on commit drop;
insert into sample_attempts(user_id,revision_id,day,answer,correct)
select n%100+1, 1, date '2020-01-01'+(n/100), 'sample', true
from generate_series(0,99999) n;
analyze sample_attempts;
explain (analyze,buffers)
select t.id,r.body,t.day,t.answer,t.correct,r.version
from sample_attempts t join public.revisions r on r.id=t.revision_id
where t.user_id=42 and t.id<90000 order by t.id desc limit 21;
rollback;
