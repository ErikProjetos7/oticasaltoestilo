-- Configurações do site (banners, campanhas, cores, contato) e preço "de/por".
-- Rode no SQL Editor do Supabase DEPOIS do schema.sql. Pode rodar mais de uma vez.
create table if not exists public.config_site (
  id int primary key default 1 check (id = 1),
  dados jsonb not null default '{}',
  atualizado_em timestamptz not null default now()
);
alter table public.config_site enable row level security;
drop policy if exists config_ler on public.config_site;
create policy config_ler on public.config_site for select using (true);
drop policy if exists config_admin on public.config_site;
create policy config_admin on public.config_site for all to authenticated using (public.eh_admin()) with check (public.eh_admin());
grant select on public.config_site to anon, authenticated;
grant insert, update on public.config_site to authenticated;
insert into public.config_site (id) values (1) on conflict do nothing;

alter table public.produtos add column if not exists preco_antigo numeric(10,2);
