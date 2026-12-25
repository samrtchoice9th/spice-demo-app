alter table public.products
  drop constraint if exists products_unit_check,
  add constraint products_unit_check check (unit in ('kg', 'Bottle', 'Pieces', 'Can', 'Tin', 'Packet', 'Box'));
alter table public.receipt_items
  drop constraint if exists receipt_items_unit_check,
  add constraint receipt_items_unit_check check (unit in ('kg', 'Bottle', 'Pieces', 'Can', 'Tin', 'Packet', 'Box'));

-- Renaming a product must preserve the unit on earlier receipts.
drop trigger if exists receipt_item_unit on public.receipt_items;
create trigger receipt_item_unit before insert or update of qty
on public.receipt_items for each row execute function public.set_receipt_item_unit();
