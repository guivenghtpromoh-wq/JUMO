# JUMO — Security Specification (Phase 0)

## 1. Data Invariants
1. **Admin Privilege Isolation**: Only verified owner email `guivenghtpromo@gmail.com` (`email_verified == true`) or UIDs present in `/admins/{uid}` possess admin privileges. Clients can never write to `/admins`.
2. **Self-Assigned Role Prevention**: Users creating `/users/{uid}` must have `role == 'customer'` and `accountStatus == 'active'`; role escalation via profile update is denied.
3. **PII Separation**: Email, phone, and shipping addresses live in `/users/{uid}/private/info` and `/users/{uid}/addresses/{addressId}` — readable exclusively by the owning UID or admin.
4. **Order Integrity**: Clients creating an order must set `userId == request.auth.uid`, `status == 'pending_payment'` (or `'pending'`), and `paymentStatus == 'unpaid'`. Clients can never set `paymentStatus == 'paid'` or change order totals after creation.
5. **Immutable Audit Trails**: `/inventoryMovements`, `/orders/{orderId}/history`, and `/auditLogs` cannot be modified or deleted by clients.
6. **Review Moderation**: Customer-submitted reviews always start with `approved == false` until approved by an admin.
7. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps on write must equal `request.time`.
8. **Size & ID Poisoning Guards**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string/array field enforces strict upper bounds.

## 2. The Dirty Dozen Adversarial Payloads
1. **Privilege Escalation on Signup**: `POST /users/{uid}` with `role: "admin"`. Expected: `PERMISSION_DENIED`.
2. **Email Spoofing Admin**: Auth token with `email: "guivenghtpromo@gmail.com", email_verified: false` reading `/orders`. Expected: `PERMISSION_DENIED`.
3. **Forged Paid Order**: `POST /orders/{id}` with `paymentStatus: "paid", status: "paid"`. Expected: `PERMISSION_DENIED`.
4. **Shadow Ghost Field**: `POST /products/{id}` or `/users/{uid}` with extra field `isVerified: true`. Expected: `PERMISSION_DENIED`.
5. **ID Poisoning**: `PUT /users/{1500_char_id}` or path with invalid characters. Expected: `PERMISSION_DENIED`.
6. **Cross-User PII Read**: Customer A attempting `GET /users/{customerB}/private/info`. Expected: `PERMISSION_DENIED`.
7. **Cross-User Order Scrape**: Customer A calling `LIST /orders` without `userId == customerA`. Expected: `PERMISSION_DENIED`.
8. **Self-Approving Review**: Customer submitting `/reviews/{id}` with `approved: true`. Expected: `PERMISSION_DENIED`.
9. **Audit Log Tampering**: Admin or user attempting `DELETE /auditLogs/{id}` or `UPDATE /inventoryMovements/{id}`. Expected: `PERMISSION_DENIED`.
10. **Forged Client Timestamp**: `POST /orders/{id}` with backdated `createdAt` (`!= request.time`). Expected: `PERMISSION_DENIED`.
11. **Value Poisoning on Update**: Updating `/users/{uid}` `displayName` to a boolean or 20KB string. Expected: `PERMISSION_DENIED`.
12. **Draft Product Leak**: Unauthenticated visitor attempting `GET /products/{draftProductId}`. Expected: `PERMISSION_DENIED`.
