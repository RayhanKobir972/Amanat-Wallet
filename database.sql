-- 1. Drop existing tables to start fresh
drop table if exists public.transactions;
drop table if exists public.persons;
drop table if exists public.budgets;

-- 2. Recreate Budgets Table
create table public.budgets (
  user_id uuid references auth.users not null primary key,
  overall_limit numeric not null default 25000,
  category_budgets jsonb default '[]'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Recreate Transactions Table (id is changed to text)
-- Categories: food, transport, rent, shopping, utilities, medical, education, entertainment, investment, salary, business, others
-- Bazaar categories: bazaar_sobji, bazaar_mach, bazaar_mangso, bazaar_groceries
create table public.transactions (
  id text primary key,
  user_id uuid references auth.users not null,
  amount numeric not null,
  category text not null,
  description text,
  date date not null,
  type text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. Recreate Persons (Debts/Loans) Table (id is changed to text)
create table public.persons (
  id text primary key,
  user_id uuid references auth.users not null,
  name text not null,
  entries jsonb default '[]'::jsonb,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Row Level Security (RLS) on all tables
alter table public.budgets enable row level security;
alter table public.transactions enable row level security;
alter table public.persons enable row level security;

-- Create RLS Policies for Budgets Table
create policy "Users can view own budgets." on public.budgets for select using (auth.uid() = user_id);
create policy "Users can update own budgets." on public.budgets for all using (auth.uid() = user_id);

-- Create RLS Policies for Transactions Table
create policy "Users can view own transactions." on public.transactions for select using (auth.uid() = user_id);
create policy "Users can insert own transactions." on public.transactions for insert with check (auth.uid() = user_id);
create policy "Users can update own transactions." on public.transactions for update using (auth.uid() = user_id);
create policy "Users can delete own transactions." on public.transactions for delete using (auth.uid() = user_id);

-- Create RLS Policies for Persons Table
create policy "Users can view own persons." on public.persons for select using (auth.uid() = user_id);
create policy "Users can insert own persons." on public.persons for insert with check (auth.uid() = user_id);
create policy "Users can update own persons." on public.persons for update using (auth.uid() = user_id);
create policy "Users can delete own persons." on public.persons for delete using (auth.uid() = user_id);