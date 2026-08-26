# Security Specification: DentoApp

## Data Invariants
1. A user profile cannot be created with `isApproved: true` unless by an admin or self-sign-up for Patients (Patients are auto-approved).
2. Doctors and Students must be approved by an Admin to access their core tabs.
3. Only Admins can manage the `materials` collection.
4. Orders can be created by any approved Doctor/Student, but only updated (completed) by an Admin.
5. PatientRequests can be created by any Patient.
6. A PatientRequest status can only be changed from 'available' to 'taken' by a Student, and `studentUid` must match the current user.
7. Admin role is assigned via a trusted field in Firestore, but for this demo, we'll bootstrap one via email or a specific check.

## The Dirty Dozen Payloads (Targeting Permission Denied)
1. **Unauthorized Approval**: User tries to update their own `isApproved` field to `true`.
2. **Material Tampering**: Non-admin tries to `create` or `update` a material.
3. **Role Spoofing**: User tries to change their `role` to 'admin' during creation.
4. **Order Status Hijack**: Student tries to mark their order as 'completed'.
5. **Patient Stealing**: Student A tries to change a PatientRequest already taken by Student B.
6. **Information Scraping**: Unauthenticated user tries to `list` the `users` collection.
7. **Phone Leak**: Unauthenticated user tries to `get` a patient's phone number without being a student.
8. **Admin Injection**: User tries to create an entry in the (fictional) `admins` collection to elevate privileges.
9. **Payload Bloat**: User tries to inject a 1MB string into the `condition` field.
10. **ID Poisoning**: User tries to create a custom ID with malicious characters for a `material`.
11. **Shadow Update**: User tries to add a `discountCode: 100` field to an order.
12. **Time Travel**: User tries to set a past `createdAt` timestamp.
