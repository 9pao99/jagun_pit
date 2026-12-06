-- รันใน Supabase > SQL Editor
create table chickens (
  id uuid primary key default gen_random_uuid(),
  code text,                       -- รหัส/เบอร์ประจำตัว
  name text not null,
  sex text check (sex in ('ผู้','เมีย')) default 'ผู้',
  breed text,                      -- สายพันธุ์ เช่น พม่า
  birth_date date,
  weight_kg numeric(5,2),
  owner text,
  sire_id uuid references chickens(id) on delete set null,  -- พ่อ (ในระบบ)
  sire_name text,                                           -- พ่อ (พิมพ์ชื่อ ถ้าไม่มีในระบบ)
  dam_id uuid references chickens(id) on delete set null,   -- แม่ (ในระบบ)
  dam_name text,
  notes text,
  photos text[] not null default '{}',
  created_at timestamptz default now()
);
alter table chickens enable row level security;
create policy "auth all" on chickens for all to authenticated using (true) with check (true);

insert into storage.buckets (id, name, public) values ('chicken-photos','chicken-photos',true);
create policy "auth upload" on storage.objects for all to authenticated
  using (bucket_id='chicken-photos') with check (bucket_id='chicken-photos');
create policy "public read" on storage.objects for select using (bucket_id='chicken-photos');
