create extension if not exists btree_gist;

alter table sprints
  add constraint sprints_no_overlap
  exclude using gist (project_id with =, daterange(start_date, end_date, '[]') with &&);
