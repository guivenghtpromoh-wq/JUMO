-- The public contact page redirects visitors to WhatsApp; it does not submit database messages.
-- Remove the unused anonymous insert path and reserve any future inserts for an AAL2 admin.
drop policy if exists "Visitors and admin insert contact messages" on public.contact_messages;
create policy "Admin insert contact messages"
on public.contact_messages
for insert
to authenticated
with check ((select public.jumo_is_admin()) and status = 'new');
revoke insert on table public.contact_messages from anon;
