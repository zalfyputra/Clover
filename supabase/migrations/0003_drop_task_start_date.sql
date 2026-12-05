-- Tasks use due_date only; a task inherits its timing from its sprint.
alter table tasks drop column start_date;
