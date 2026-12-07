create table learning_xp (
 user_id bigint not null references users on delete cascade,
 lesson_id bigint not null references lessons,
 attempt_id bigint not null unique references attempts on delete cascade,
 xp smallint not null check(xp > 0),
 primary key(user_id,lesson_id)
);

-- Use the earliest stored submission per lesson, including superseded revisions.
insert into learning_xp(user_id,lesson_id,attempt_id,xp)
select distinct on (a.user_id,r.lesson_id) a.user_id,r.lesson_id,a.id,10
from attempts a join revisions r on r.id=a.revision_id
order by a.user_id,r.lesson_id,a.id;
