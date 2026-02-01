-- Create a function to safely decrement stock
create or replace function decrement_stock(row_id uuid, quantity int)
returns int
language plpgsql
security definer
as $$
declare
  current_stock int;
  new_stock int;
begin
  -- Lock the row for update to prevent race conditions
  select available_tickets into current_stock
  from batches
  where id = row_id
  for update;

  if not found then
    raise exception 'Batch not found';
  end if;

  if current_stock < quantity then
    raise exception 'Insufficient stock. Available: %, Requested: %', current_stock, quantity;
  end if;

  new_stock := current_stock - quantity;

  update batches
  set available_tickets = new_stock
  where id = row_id;

  return new_stock;
end;
$$;
