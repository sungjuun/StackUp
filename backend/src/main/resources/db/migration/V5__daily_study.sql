create table daily_study (
 user_id bigint not null references users on delete cascade,
 day date not null,
 goal int not null check(goal between 1 and 3),
 zone text not null,
 primary key(user_id,day)
);

create table daily_slots (
 user_id bigint not null,
 day date not null,
 position int not null check(position between 1 and 3),
 revision_id bigint not null references revisions,
 primary key(user_id,day,position),
 unique(user_id,day,revision_id),
 foreign key(user_id,day) references daily_study on delete cascade
);
