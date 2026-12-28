# Security Specification — Omega Tuition Media (CMC Tutors)

## Data Invariants
1. **PII Isolation**: Neither `tutors` nor `applications` expose a tutor's phone number, email, Student ID image, or NID image before acceptance. Mandatory verification images live exclusively in `tutor_documents/{tutorId}` (owner + admin only).
2. **Guardian Contact Privacy**: Guardian phone numbers and exact addresses live exclusively in `tuition_contacts/{tuitionId}` (guardian owner + accepted tutor + admin only).
3. **Immutable Ownership & College**: `tutors.college` is strictly locked to `'Chittagong Medical College'`. Users cannot self-assign `verified: true` or `verificationStatus: 'approved'` or alter `role` after creation.
4. **Application Relational Integrity**: Every `applications` document must reference an existing open `tuitions` document with matching `guardianId`, and must be created with `status: 'pending'` and `tutorPhoneShared: ''`.
5. **Terminal State Lock**: Declined applications are terminal for non-admin users. Accepted applications allow the tutor owner only to populate `tutorPhoneShared`.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`.

## The Dirty Dozen Adversarial Payloads
1. Self-verifying tutor: `POST /tutors/{uid}` with `verified: true, verificationStatus: 'approved'` -> DENIED.
2. Non-CMC college spoof: `POST /tutors/{uid}` with `college: 'Other University'` -> DENIED.
3. Cross-user ID read: `GET /tutor_documents/{otherUid}` by signed-in non-admin -> DENIED.
4. Phone leak on apply: `POST /applications/{id}` with `tutorPhoneShared: '01700000000'` -> DENIED.
5. Role escalation: `PATCH /users/{uid}` with `role: 'admin'` -> DENIED.
6. Shadow field injection: `POST /tuitions/{id}` with extra field `featured: true` -> DENIED.
7. Orphan application: `POST /applications/{id}` referencing nonexistent `tuitionId` -> DENIED.
8. Guardian spoofing on application: `POST /applications/{id}` with mismatched `guardianId` -> DENIED.
9. Reopening declined application: `PATCH /applications/{id}` (`declined` -> `accepted`) by guardian -> DENIED.
10. Unverified email admin spoof: `GET /admins/{uid}` with matching email string and `email_verified: false` -> DENIED.
11. Oversized ID poisoning: `POST /tuitions/{'a'.repeat(200)}` -> DENIED.
12. Cross-user tuition contact scrape: `GET /tuition_contacts/{tuitionId}` by non-accepted tutor -> DENIED.
