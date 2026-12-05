-- Advanced Task Manager & Team Collaboration
-- Run this whole file once in the Supabase SQL Editor.

-- 1. Tables ------------------------------------------------------------

-- Parent table: one category can have many tasks.
create table if not exists categories (
  id   bigint generated always as identity primary key,
  name text not null
);

-- Child table: each task belongs to at most one category (foreign key).
create table if not exists tasks (
  id          bigint generated always as identity primary key,
  title       text not null,
  description text,
  completed   boolean default false,
  category_id bigint references categories(id)
);

-- 2. Seed data ---------------------------------------------------------

insert into categories (name) values
  ('University'),
  ('Work'),
  ('Personal');

insert into tasks (title, description, completed, category_id) values
  ('Finish team project', 'Task manager with Supabase', false,
     (select id from categories where name = 'University')),
  ('Prepare for oral defense', 'Review code and SQL', false,
     (select id from categories where name = 'University')),
  ('Send weekly report', 'Email the report to the manager', true,
     (select id from categories where name = 'Work')),
  ('Buy groceries', 'Milk, bread, eggs', false,
     (select id from categories where name = 'Personal'));

-- 3. Row Level Security ------------------------------------------------
-- RLS is on, and these policies let the public "anon" role
-- (used by the publishable key) read and write both tables.

alter table categories enable row level security;
alter table tasks      enable row level security;

create policy "anon select categories" on categories for select to anon using (true);
create policy "anon insert categories" on categories for insert to anon with check (true);
create policy "anon update categories" on categories for update to anon using (true) with check (true);
create policy "anon delete categories" on categories for delete to anon using (true);

create policy "anon select tasks" on tasks for select to anon using (true);
create policy "anon insert tasks" on tasks for insert to anon with check (true);
create policy "anon update tasks" on tasks for update to anon using (true) with check (true);
create policy "anon delete tasks" on tasks for delete to anon using (true);
