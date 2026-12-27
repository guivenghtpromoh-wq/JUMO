# JUMO — Supabase Security Specification

## 1. Single backend
- Supabase is the only application data and identity provider.
- Supabase Auth handles the private administrator session through a verified email magic link.
- Supabase Postgres stores catalogue, variants, inventory, settings, contact messages and audit events.
- Supabase Storage stores product images and videos in the `jumo-product-media` bucket.
- No Firebase, Firestore, Firebase Storage, Filebase, or client-side privileged key is used.

## 2. Administrator identity
- The only authorized administrator email is `guivenghtpromo@gmail.com`.
- The application sends a Supabase Auth magic link only for this fixed address.
- RLS evaluates the signed Supabase JWT email through `public.jumo_is_admin()`.
- Media Edge Function independently validates the bearer token with `supabase.auth.getUser(token)`, then checks the same email and a confirmed email timestamp.
- The Supabase secret/service-role key is restricted to the Edge Function environment. It must never be bundled into the browser application.
- Public account registration and customer account workflows are not part of the storefront.

## 3. Database access
- RLS is enabled on all nine public tables: `categories`, `brands`, `products`, `product_variants`, `product_media`, `inventory_movements`, `store_settings`, `contact_messages`, and `audit_logs`.
- Visitors can read active categories and brands, published products, their variants and media, and public store settings.
- Only the authorized administrator can create, update, or delete catalogue, inventory, settings, and audit data.
- Visitors can insert contact messages only with status `new`; reading and managing messages is administrator-only.
- Draft and archived products are not visible to visitors.
- Stock changes use the `jumo_adjust_variant_stock` SQL function, which checks the admin identity, locks the variant row, prevents negative stock, writes an inventory movement, and updates the product stock total atomically.

## 4. Product media
- The `jumo-product-media` bucket is public-read and limited to 50 MiB per object.
- Accepted formats: JPEG, PNG, WebP, GIF, MP4, WebM and QuickTime.
- Upload and deletion are mediated by the `jumo-media` Edge Function.
- The function verifies the Supabase Auth user, validates file type and signature, checks size and product path, and uses a server-only secret for Storage writes.
- No browser-side upload or delete policy grants public write access.

## 5. Data integrity
- Product and variant IDs are sanitized before database operations.
- Product deletion cascades to its variants, media metadata and inventory history.
- Storage objects are removed through the Edge Function when media or products are deleted.
- No fictitious products, brands, or categories are seeded.
- Store defaults are HTG, French, and the configured JUMO WhatsApp contact.
- Production data is never replaced by demo or seed catalogue data.

## 6. Release validation
- Run dependency installation, TypeScript checks and production build.
- Verify public catalogue reads and administrator-only writes.
- Verify upload, public retrieval and deletion of an image and video.
- Verify negative stock changes are rejected and successful changes are audited.
- Check Supabase security, performance and health advisors before production deployment.
