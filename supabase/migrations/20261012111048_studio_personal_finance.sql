-- Replace the unused cash-denomination capability with user-owned finance data.
insert into iam.capabilities(key,product_key,resource,action,description)
select 'studio.finance.'||action,'studio','finance',action,'Personal accounts, transactions, categories and budgets'
from unnest(array['read','create','update','delete']) action on conflict(key) do nothing;
insert into iam.role_capabilities(role_key,capability_key)
select role_key,replace(capability_key,'studio.calculator.','studio.finance.')
from iam.role_capabilities where capability_key like 'studio.calculator.%'
on conflict do nothing;
delete from iam.role_capabilities where capability_key like 'studio.calculator.%';
delete from iam.capabilities where key like 'studio.calculator.%';
drop table studio.currency_calculation_denominations;
drop table studio.currency_calculations;

create table studio.finance_accounts (
 id uuid primary key default foundation.uuid_v7(),
 user_id uuid not null references auth.users(id) on delete cascade,
 name text not null check(length(btrim(name)) between 1 and 120),
 kind text not null check(kind in('bank','cash','wallet','savings','credit')),
 icon text not null default 'wallet',color text not null default 'sage',
 opening_minor bigint not null default 0 check(abs(opening_minor)<=999999999999),
 archived boolean not null default false,created_at timestamptz not null default now(),
 unique(id,user_id)
);
create table studio.finance_settings (
 user_id uuid primary key references auth.users(id) on delete cascade,
 currency text not null default 'INR' check(currency in('INR','USD','EUR','GBP','JPY','AUD','CAD')),
 show_decimals boolean not null default true,
 default_view text not null default 'records' check(default_view in('records','accounts','categories','budgets','analysis')),
 date_format text not null default 'dd/mm/yyyy' check(date_format in('dd/mm/yyyy','yyyy-mm-dd')),
 default_account_id uuid,
 foreign key(default_account_id,user_id) references studio.finance_accounts(id,user_id)
);
create table studio.finance_categories (
 id uuid primary key default foundation.uuid_v7(),user_id uuid not null references auth.users(id) on delete cascade,
 parent_id uuid,name text not null check(length(btrim(name)) between 1 and 120),
 kind text not null check(kind in('expense','income')),
 icon text not null default 'tag',color text not null default 'sage',position integer not null default 0,
 archived boolean not null default false,
 unique(id,user_id),foreign key(parent_id,user_id) references studio.finance_categories(id,user_id)
);
create index finance_categories_parent on studio.finance_categories(user_id,parent_id);
create table studio.finance_transactions (
 id uuid primary key default foundation.uuid_v7(),user_id uuid not null references auth.users(id) on delete cascade,
 kind text not null check(kind in('expense','income','transfer')),account_id uuid not null,destination_id uuid,category_id uuid,
 amount_minor bigint not null check(amount_minor between 1 and 999999999999),
 occurred_on date not null,note text not null default '' check(length(note)<=2000),
 created_at timestamptz not null default now(),
 foreign key(account_id,user_id) references studio.finance_accounts(id,user_id),
 foreign key(destination_id,user_id) references studio.finance_accounts(id,user_id),
 foreign key(category_id,user_id) references studio.finance_categories(id,user_id),
 check((kind='transfer' and destination_id is not null and destination_id<>account_id and category_id is null)
    or(kind<>'transfer' and destination_id is null and category_id is not null))
);
create index finance_transactions_month on studio.finance_transactions(user_id,occurred_on desc,id);
create index finance_transactions_account on studio.finance_transactions(user_id,account_id);
create index finance_transactions_destination on studio.finance_transactions(user_id,destination_id) where destination_id is not null;
create table studio.finance_budgets (
 id uuid primary key default foundation.uuid_v7(),user_id uuid not null references auth.users(id) on delete cascade,
 month date not null check(extract(day from month)=1),kind text not null check(kind in('expense','income')),
 category_id uuid,amount_minor bigint not null check(amount_minor between 1 and 999999999999),
 foreign key(category_id,user_id) references studio.finance_categories(id,user_id)
);
create unique index finance_budget_category on studio.finance_budgets(user_id,month,kind,category_id) where category_id is not null;
create unique index finance_budget_overall on studio.finance_budgets(user_id,month,kind) where category_id is null;

create function studio.validate_finance_category() returns trigger language plpgsql security invoker set search_path='' as $$
declare parent studio.finance_categories;
begin
 perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,1));
 if new.parent_id is not null then
   select * into parent from studio.finance_categories where id=new.parent_id and user_id=new.user_id;
   if not found or parent.kind<>new.kind then raise exception using errcode='22023',message='Parent category must belong to the same owner and type'; end if;
   if exists(with recursive chain as (
     select id,parent_id from studio.finance_categories where id=new.parent_id and user_id=new.user_id
     union select c.id,c.parent_id from studio.finance_categories c join chain on c.id=chain.parent_id where c.user_id=new.user_id
   ) select 1 from chain where id=new.id) then raise exception using errcode='22023',message='Category hierarchy cannot contain a cycle'; end if;
 end if;
 if tg_op='UPDATE' and new.kind<>old.kind and (
   exists(select 1 from studio.finance_categories where parent_id=old.id)
   or exists(select 1 from studio.finance_transactions where category_id=old.id)
   or exists(select 1 from studio.finance_budgets where category_id=old.id)
 ) then raise exception using errcode='22023',message='A used category cannot change income/expense type'; end if;
 return new;
end $$;
create trigger validate_finance_category before insert or update on studio.finance_categories for each row execute function studio.validate_finance_category();

create function studio.validate_finance_record() returns trigger language plpgsql security invoker set search_path='' as $$
declare category studio.finance_categories;
begin
 if new.category_id is not null then
   select * into category from studio.finance_categories where id=new.category_id and user_id=new.user_id;
   if not found or category.kind<>new.kind then raise exception using errcode='22023',message='Category type must match the transaction or budget'; end if;
   if exists(with recursive chain as(
     select id,parent_id,archived from studio.finance_categories where id=category.id and user_id=new.user_id
     union select c.id,c.parent_id,c.archived from studio.finance_categories c join chain on c.id=chain.parent_id where c.user_id=new.user_id
   )select 1 from chain where archived) then raise exception using errcode='22023',message='Archived categories cannot receive new records'; end if;
 end if;
 if tg_table_name='finance_transactions' then
 if (
   not exists(select 1 from studio.finance_accounts where id=new.account_id and user_id=new.user_id and not archived)
   or(new.destination_id is not null and not exists(select 1 from studio.finance_accounts where id=new.destination_id and user_id=new.user_id and not archived))
 ) then raise exception using errcode='22023',message='Select active accounts owned by you'; end if;
 end if;
 return new;
end $$;
create trigger validate_finance_transaction before insert or update on studio.finance_transactions for each row execute function studio.validate_finance_record();
create trigger validate_finance_budget before insert or update on studio.finance_budgets for each row execute function studio.validate_finance_record();

create function studio.validate_finance_currency() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,2));
 if tg_op='UPDATE' and new.currency<>old.currency and exists(select 1 from studio.finance_accounts where user_id=new.user_id) then
   raise exception using errcode='22023',message='Currency is fixed once accounts exist; amounts cannot be relabeled';
 end if;
 return new;
end $$;
create trigger validate_finance_currency before update on studio.finance_settings for each row execute function studio.validate_finance_currency();

-- Balances are derived from recorded opening amounts and current transactions.
-- A transfer is one atomic row contributing one debit and one credit.
create function studio.finance_overview(p_month date) returns jsonb
language sql stable security invoker set search_path='' as $$
with recursive tree as (
 select id ancestor,id descendant,user_id from studio.finance_categories where user_id=(select auth.uid())
 union all select tree.ancestor,child.id,tree.user_id from tree join studio.finance_categories child on child.parent_id=tree.descendant and child.user_id=tree.user_id
), month_records as (
 select * from studio.finance_transactions where user_id=(select auth.uid())
 and occurred_on>=date_trunc('month',p_month)::date and occurred_on<(date_trunc('month',p_month)+interval '1 month')::date
), category_totals as (
 select tree.ancestor,sum(record.amount_minor)::text total from tree join month_records record on record.category_id=tree.descendant group by tree.ancestor
)
select jsonb_build_object(
 'accounts',coalesce((select jsonb_agg(to_jsonb(account)||jsonb_build_object('balance_minor',(
   account.opening_minor+coalesce((select sum(case when record.kind='income' then record.amount_minor else -record.amount_minor end) from studio.finance_transactions record where record.user_id=account.user_id and record.account_id=account.id),0)
   +coalesce((select sum(amount_minor) from studio.finance_transactions record where record.user_id=account.user_id and record.destination_id=account.id),0)
 )::text) order by account.created_at) from studio.finance_accounts account where account.user_id=(select auth.uid())),'[]'::jsonb),
 'categories',coalesce((select jsonb_agg(to_jsonb(category)||jsonb_build_object('actual_minor',coalesce(total.total,'0')) order by category.position,category.name) from studio.finance_categories category left join category_totals total on total.ancestor=category.id where category.user_id=(select auth.uid())),'[]'::jsonb),
 'expense_minor',coalesce((select sum(amount_minor)::text from month_records where kind='expense'),'0'),
 'income_minor',coalesce((select sum(amount_minor)::text from month_records where kind='income'),'0')
);
$$;
revoke all on function studio.finance_overview(date) from public,anon;
grant execute on function studio.finance_overview(date) to authenticated,service_role;

-- Exact resource capabilities, ownership, and immutable owner constraints.
do $$ declare resource text; begin
 foreach resource in array array['finance_accounts','finance_settings','finance_categories','finance_transactions','finance_budgets'] loop
   execute format('alter table studio.%I enable row level security',resource);
   execute format('create policy finance_read_owned on studio.%I for select to authenticated using(user_id=(select auth.uid()) and (select iam_private.has_capability(''studio.finance.read'')))',resource);
   execute format('create policy finance_create_owned on studio.%I for insert to authenticated with check(user_id=(select auth.uid()) and (select iam_private.has_capability(''studio.finance.create'')))',resource);
   execute format('create policy finance_update_owned on studio.%I for update to authenticated using(user_id=(select auth.uid()) and (select iam_private.has_capability(''studio.finance.update''))) with check(user_id=(select auth.uid()) and (select iam_private.has_capability(''studio.finance.update'')))',resource);
   execute format('create policy finance_delete_owned on studio.%I for delete to authenticated using(user_id=(select auth.uid()) and (select iam_private.has_capability(''studio.finance.delete'')))',resource);
   execute format('revoke all on studio.%I from anon',resource);
   execute format('grant select,insert,update,delete on studio.%I to authenticated',resource);
   execute format('grant all on studio.%I to service_role',resource);
 end loop;
end $$;
revoke all on function studio.validate_finance_category(),studio.validate_finance_record(),studio.validate_finance_currency() from public,anon;
create function studio.initialize_finance_settings() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,2));
 insert into studio.finance_settings(user_id) values(new.user_id) on conflict(user_id) do nothing;
 return new;
end $$;
create trigger initialize_finance_settings before insert on studio.finance_accounts for each row execute function studio.initialize_finance_settings();
revoke all on function studio.initialize_finance_settings() from public,anon;

-- Settings cannot be removed to bypass the fixed-currency invariant. Account
-- deletion still cascades through the Auth foreign key.
drop policy finance_delete_owned on studio.finance_settings;
revoke delete on studio.finance_settings from authenticated;

-- One stable statement snapshot keeps transfers/records and derived account
-- inputs consistent in backups even while another device is editing.
create function studio.finance_backup() returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare resource text;size bigint;begin
 if auth.uid() is null or not iam_private.has_capability('studio.finance.read') then raise exception using errcode='42501',message='Finance read access is not assigned';end if;
 foreach resource in array array['finance_accounts','finance_categories','finance_transactions','finance_budgets','finance_settings'] loop
   execute format('select count(*) from studio.%I where user_id=$1',resource) into size using auth.uid();
   if size>100000 then raise exception using errcode='54000',message='This export is too large; export filtered record pages instead';end if;
 end loop;
 return jsonb_build_object(
 'finance_accounts',coalesce((select jsonb_agg(to_jsonb(item) order by id) from studio.finance_accounts item where user_id=auth.uid()),'[]'::jsonb),
 'finance_categories',coalesce((select jsonb_agg(to_jsonb(item) order by id) from studio.finance_categories item where user_id=auth.uid()),'[]'::jsonb),
 'finance_transactions',coalesce((select jsonb_agg(to_jsonb(item) order by id) from studio.finance_transactions item where user_id=auth.uid()),'[]'::jsonb),
 'finance_budgets',coalesce((select jsonb_agg(to_jsonb(item) order by id) from studio.finance_budgets item where user_id=auth.uid()),'[]'::jsonb),
 'finance_settings',coalesce((select jsonb_agg(to_jsonb(item)) from studio.finance_settings item where user_id=auth.uid()),'[]'::jsonb));
end $$;
revoke all on function studio.finance_backup() from public,anon;
grant execute on function studio.finance_backup() to authenticated,service_role;
create index finance_account_owner_order on studio.finance_accounts(user_id,created_at);
