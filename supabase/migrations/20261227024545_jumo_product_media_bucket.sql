insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'jumo-product-media',
  'jumo-product-media',
  true,
  52428800,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm',
    'video/quicktime'
  ]
)
on conflict (id) do update
set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read JUMO product media" on storage.objects;

create policy "Public can read JUMO product media"
on storage.objects
for select
to public
using (bucket_id = 'jumo-product-media');
