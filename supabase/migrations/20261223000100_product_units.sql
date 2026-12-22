alter table public.products add column if not exists unit text not null default 'kg'
  check (unit in ('kg', 'Bottle', 'Pieces', 'Can', 'Tin'));
alter table public.receipt_items add column if not exists unit text not null default 'kg'
  check (unit in ('kg', 'Bottle', 'Pieces', 'Can', 'Tin'));

-- Snapshot the shop's unit for reprints, including receipts from older clients.
create or replace function public.set_receipt_item_unit()
returns trigger language plpgsql set search_path = public as $$
begin
  select coalesce((
    select p.unit from public.products p
    join public.receipts r on r.shop_id = p.shop_id
    where r.id = new.receipt_id and p.name = new.item_name
    limit 1
  ), 'kg') into new.unit;
  if new.unit <> 'kg' and new.qty <> trunc(new.qty) then
    raise exception 'Enter a whole quantity for %', new.item_name;
  end if;
  return new;
end;
$$;

drop trigger if exists receipt_item_unit on public.receipt_items;
create trigger receipt_item_unit before insert or update of qty, item_name
on public.receipt_items for each row execute function public.set_receipt_item_unit();
