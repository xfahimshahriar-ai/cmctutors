import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ApplicationStatus,
  Gender,
  GenderPreference,
  GuardianAuthRecord,
  GuardianNotification,
  GuardianSession,
  GuardianTuitionRecord,
  TuitionApplication,
  TuitionPost,
  TutorAuthRecord,
  TutorDocument,
  TutorProfile,
  TutorSession,
  VerificationStatus,
} from '../types';
import {
  computePhoneKey,
  constantTimeEqual,
  derivePinHash,
  generateSalt,
  isValidPin,
} from '../utils/cryptoAuth';
import {
  CMC_COLLEGE_NAME,
  COOLDOWN_MS,
  isTuitionAvailableForApply,
  isValidBdPhone,
  normalizeBdPhone,
} from '../utils/rules';
import { db, handleFirestoreError, OperationType } from './firebase';

function toMillis(val: unknown): number {
  if (typeof val === 'number') return val;
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

export async function registerTutorWithPhonePin(params: {
  phone: string;
  pin: string;
  name: string;
  year: string;
  batch: string;
  course: string;
  gender: Gender;
  photoUrl: string;
}): Promise<TutorSession> {
  const normalizedPhone = normalizeBdPhone(params.phone);
  if (!isValidBdPhone(normalizedPhone)) {
    throw new Error('INVALID_PHONE');
  }
  if (!isValidPin(params.pin)) {
    throw new Error('INVALID_PIN');
  }

  const phoneKey = await computePhoneKey(normalizedPhone, 't');
  const authRef = doc(db, 'tutor_auth', phoneKey);

  try {
    const existing = await getDoc(authRef);
    if (existing.exists()) {
      throw new Error('PHONE_EXISTS');
    }

    const salt = generateSalt();
    const pinHash = await derivePinHash(normalizedPhone, params.pin, salt);
    const tutorId = `tutor_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const safeName = params.name.trim().slice(0, 100);

    const batch = writeBatch(db);
    batch.set(authRef, {
      phoneKey,
      tutorId,
      name: safeName,
      salt,
      pinHash,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'tutors', tutorId), {
      uid: tutorId,
      name: safeName,
      college: CMC_COLLEGE_NAME,
      year: params.year.slice(0, 40),
      batch: params.batch.trim().slice(0, 30),
      course: params.course.slice(0, 60),
      subjects: ['Biology', 'Chemistry'],
      experience: '',
      preferredAreas: ['Panchlaish'],
      expectedSalary: 8000,
      gender: params.gender,
      bio: '',
      photoUrl: params.photoUrl.slice(0, 200000),
      verified: false,
      verificationStatus: 'pending',
      hasDocuments: false,
      cooldownUntilMs: 0,
      activeApplicationId: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'tutor_documents', tutorId), {
      uid: tutorId,
      phone: normalizedPhone,
      birthYear: 2002,
      studentIdImage: '',
      nidImage: '',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return { uid: tutorId, phoneKey, name: safeName };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'PHONE_EXISTS' ||
        error.message === 'INVALID_PHONE' ||
        error.message === 'INVALID_PIN')
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `tutor_auth/${phoneKey}`);
  }
}

export async function loginTutorWithPhonePin(
  phone: string,
  pin: string
): Promise<TutorSession> {
  const normalizedPhone = normalizeBdPhone(phone);
  if (!isValidBdPhone(normalizedPhone)) {
    throw new Error('INVALID_PHONE');
  }
  if (!isValidPin(pin)) {
    throw new Error('INVALID_PIN');
  }

  const phoneKey = await computePhoneKey(normalizedPhone, 't');
  try {
    const snap = await getDoc(doc(db, 'tutor_auth', phoneKey));
    if (!snap.exists()) {
      throw new Error('INVALID_CREDENTIALS');
    }
    const record = snap.data() as TutorAuthRecord;
    const computedHash = await derivePinHash(normalizedPhone, pin, record.salt);
    if (!constantTimeEqual(computedHash, record.pinHash)) {
      throw new Error('INVALID_CREDENTIALS');
    }
    return {
      uid: record.tutorId,
      phoneKey: record.phoneKey,
      name: record.name,
    };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'INVALID_CREDENTIALS' ||
        error.message === 'INVALID_PHONE' ||
        error.message === 'INVALID_PIN')
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, `tutor_auth/${phoneKey}`);
  }
}

export async function registerGuardianWithPhonePin(params: {
  phone: string;
  pin: string;
  name: string;
}): Promise<GuardianSession> {
  const normalizedPhone = normalizeBdPhone(params.phone);
  if (!isValidBdPhone(normalizedPhone)) {
    throw new Error('INVALID_PHONE');
  }
  if (!isValidPin(params.pin)) {
    throw new Error('INVALID_PIN');
  }

  const phoneKey = await computePhoneKey(normalizedPhone, 'g');
  const authRef = doc(db, 'guardian_auth', phoneKey);

  try {
    const existing = await getDoc(authRef);
    if (existing.exists()) {
      throw new Error('PHONE_EXISTS');
    }

    const salt = generateSalt();
    const pinHash = await derivePinHash(normalizedPhone, params.pin, salt);
    const safeName = params.name.trim().slice(0, 100);

    await setDoc(authRef, {
      phoneKey,
      name: safeName,
      salt,
      pinHash,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return { phoneKey, phone: normalizedPhone, name: safeName };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'PHONE_EXISTS' ||
        error.message === 'INVALID_PHONE' ||
        error.message === 'INVALID_PIN')
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `guardian_auth/${phoneKey}`);
  }
}

export async function loginGuardianWithPhonePin(
  phone: string,
  pin: string
): Promise<GuardianSession> {
  const normalizedPhone = normalizeBdPhone(phone);
  if (!isValidBdPhone(normalizedPhone)) {
    throw new Error('INVALID_PHONE');
  }
  if (!isValidPin(pin)) {
    throw new Error('INVALID_PIN');
  }

  const phoneKey = await computePhoneKey(normalizedPhone, 'g');
  try {
    const snap = await getDoc(doc(db, 'guardian_auth', phoneKey));
    if (!snap.exists()) {
      throw new Error('INVALID_CREDENTIALS');
    }
    const record = snap.data() as GuardianAuthRecord;
    const computedHash = await derivePinHash(normalizedPhone, pin, record.salt);
    if (!constantTimeEqual(computedHash, record.pinHash)) {
      throw new Error('INVALID_CREDENTIALS');
    }
    return {
      phoneKey: record.phoneKey,
      phone: normalizedPhone,
      name: record.name,
    };
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message === 'INVALID_CREDENTIALS' ||
        error.message === 'INVALID_PHONE' ||
        error.message === 'INVALID_PIN')
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, `guardian_auth/${phoneKey}`);
  }
}

export async function fetchAllTutorsAdmin(): Promise<TutorProfile[]> {
  try {
    const q = query(collection(db, 'tutors'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as TutorProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'tutors');
  }
}

export async function fetchOwnTutorProfile(uid: string): Promise<TutorProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'tutors', uid));
    return snap.exists() ? (snap.data() as TutorProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `tutors/${uid}`);
  }
}

export async function fetchTutorDocument(uid: string): Promise<TutorDocument | null> {
  try {
    const snap = await getDoc(doc(db, 'tutor_documents', uid));
    return snap.exists() ? (snap.data() as TutorDocument) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `tutor_documents/${uid}`);
  }
}

export async function saveTutorProfileAndDocs(params: {
  uid: string;
  name: string;
  phone: string;
  year: string;
  batch: string;
  course: string;
  subjects: string[];
  experience: string;
  preferredAreas: string[];
  expectedSalary: number;
  gender: Gender;
  bio: string;
  photoUrl: string;
  birthYear: number;
  studentIdImage: string;
  nidImage: string;
}): Promise<void> {
  const { uid } = params;
  const hasDocs = params.studentIdImage.length >= 20 && params.nidImage.length >= 20;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'tutors', uid), {
      name: params.name.trim().slice(0, 100),
      year: params.year.slice(0, 40),
      batch: params.batch.trim().slice(0, 30),
      course: params.course.slice(0, 60),
      subjects: params.subjects.slice(0, 12),
      experience: params.experience.trim().slice(0, 600),
      preferredAreas: params.preferredAreas.slice(0, 10),
      expectedSalary: Math.max(0, Math.min(100000, Math.round(params.expectedSalary))),
      gender: params.gender,
      bio: params.bio.trim().slice(0, 800),
      photoUrl: params.photoUrl.slice(0, 200000),
      hasDocuments: hasDocs,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'tutor_documents', uid), {
      uid,
      phone: normalizeBdPhone(params.phone).slice(0, 32),
      birthYear: Math.round(params.birthYear),
      studentIdImage: params.studentIdImage.slice(0, 350000),
      nidImage: params.nidImage.slice(0, 350000),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `tutors/${uid}`);
  }
}

export async function updateTutorCooldown(
  uid: string,
  cooldownUntilMs: number,
  activeApplicationId: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'tutors', uid), {
      cooldownUntilMs,
      activeApplicationId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tutors/${uid}`);
  }
}

export async function updateTutorVerificationAdmin(
  tutorId: string,
  status: VerificationStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'tutors', tutorId), {
      verificationStatus: status,
      verified: status === 'approved',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tutors/${tutorId}`);
  }
}

export async function fetchOpenTuitions(): Promise<TuitionPost[]> {
  try {
    const now = Date.now();
    const q = query(
      collection(db, 'tuitions'),
      where('status', 'in', ['open', 'matched']),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs
      .filter((d) => !d.id.startsWith('seed-'))
      .map((d) => {
        const data = d.data() as TuitionPost;
        return { ...data, createdAtMs: toMillis(data.createdAt) };
      })
      .filter((job) => isTuitionAvailableForApply(job, now))
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
  } catch (error) {
    console.warn('Open tuitions query fallback:', error);
    return [];
  }
}

export async function fetchTuitionById(tuitionId: string): Promise<TuitionPost | null> {
  try {
    const snap = await getDoc(doc(db, 'tuitions', tuitionId));
    if (!snap.exists()) return null;
    const data = snap.data() as TuitionPost;
    return { ...data, createdAtMs: toMillis(data.createdAt) };
  } catch (error) {
    console.warn('Tuition deep-link fetch failed:', error);
    return null;
  }
}

export async function fetchAllTuitionsAdmin(): Promise<TuitionPost[]> {
  try {
    const q = query(collection(db, 'tuitions'), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as TuitionPost;
        return { ...data, createdAtMs: toMillis(data.createdAt) };
      })
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'tuitions');
  }
}

export async function createTuitionPost(params: {
  title: string;
  studentClass: string;
  curriculum: string;
  subjects: string[];
  area: string;
  addressHint: string;
  daysPerWeek: number;
  duration: string;
  salary: number;
  genderPreference: GenderPreference;
  notes: string;
  guardianPhone: string;
  fullAddress: string;
}): Promise<{ id: string; guardianPhoneKey: string }> {
  const normalizedPhone = normalizeBdPhone(params.guardianPhone);
  const guardianPhoneKey = await computePhoneKey(normalizedPhone, 'g');
  const id = `tuition_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  const shared = {
    id,
    guardianPhoneKey,
    title: params.title.trim().slice(0, 140),
    studentClass: params.studentClass.slice(0, 60),
    curriculum: params.curriculum.slice(0, 60),
    subjects: params.subjects.slice(0, 12),
    area: params.area.slice(0, 80),
    addressHint: params.addressHint.trim().slice(0, 160),
    daysPerWeek: Math.round(params.daysPerWeek),
    duration: params.duration.trim().slice(0, 40) || '1.5 hours',
    salary: Math.round(params.salary),
    genderPreference: params.genderPreference,
    notes: params.notes.trim().slice(0, 600),
    status: 'open' as const,
    acceptedTutorId: '',
    contactWindowUntilMs: 0,
    contactConfirmed: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    // Anonymized public tuition post (no guardian phone/address/name)
    batch.set(doc(db, 'tuitions', id), shared);
    // Guardian's private lookup copy keyed by hashed mobile number
    batch.set(doc(db, 'guardian_tuitions', guardianPhoneKey, 'posts', id), {
      ...shared,
      guardianPhone: normalizedPhone.slice(0, 32),
      fullAddress: params.fullAddress.trim().slice(0, 240),
    });
    await batch.commit();
    return { id, guardianPhoneKey };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `tuitions/${id}`);
  }
}

export async function fetchGuardianTuitionsByPhoneKey(
  phoneKey: string
): Promise<GuardianTuitionRecord[]> {
  try {
    const q = query(collection(db, 'guardian_tuitions', phoneKey, 'posts'), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as GuardianTuitionRecord;
        return { ...data, createdAtMs: toMillis(data.createdAt) };
      })
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `guardian_tuitions/${phoneKey}/posts`);
  }
}

export async function deleteTuitionPost(
  tuitionId: string,
  guardianPhoneKey?: string
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'tuitions', tuitionId));
    if (guardianPhoneKey) {
      batch.delete(doc(db, 'guardian_tuitions', guardianPhoneKey, 'posts', tuitionId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tuitions/${tuitionId}`);
  }
}

export async function submitTuitionApplication(params: {
  tuition: TuitionPost;
  tutor: TutorProfile;
  message: string;
}): Promise<{ id: string; cooldownUntilMs: number }> {
  const id = `app_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const notifId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const cooldownUntilMs = Date.now() + COOLDOWN_MS;
  const gKey = params.tuition.guardianPhoneKey;

  const appPayload = {
    id,
    tuitionId: params.tuition.id,
    tuitionTitle: params.tuition.title.slice(0, 140),
    guardianPhoneKey: gKey,
    tutorId: params.tutor.uid,
    tutorName: params.tutor.name.slice(0, 100),
    tutorYear: params.tutor.year.slice(0, 40),
    tutorBatch: params.tutor.batch.slice(0, 30),
    tutorCourse: params.tutor.course.slice(0, 60),
    tutorSubjects: params.tutor.subjects.slice(0, 12),
    tutorExperience: params.tutor.experience.slice(0, 600),
    tutorBio: params.tutor.bio.slice(0, 800),
    tutorPhotoUrl: params.tutor.photoUrl.slice(0, 200000),
    tutorGender: params.tutor.gender,
    tutorVerified: params.tutor.verified,
    tutorPreferredAreas: params.tutor.preferredAreas.slice(0, 10),
    tutorExpectedSalary: Math.max(0, Math.min(100000, Math.round(params.tutor.expectedSalary || 0))),
    tuitionClass: params.tuition.studentClass.slice(0, 60),
    tuitionCurriculum: params.tuition.curriculum.slice(0, 60),
    tuitionSubjects: params.tuition.subjects.slice(0, 12),
    tuitionArea: params.tuition.area.slice(0, 80),
    tuitionAddressHint: params.tuition.addressHint.slice(0, 160),
    tuitionDaysPerWeek: Math.max(1, Math.min(7, Math.round(params.tuition.daysPerWeek || 3))),
    tuitionDuration: params.tuition.duration.slice(0, 40),
    tuitionSalary: Math.max(0, Math.min(200000, Math.round(params.tuition.salary || 0))),
    tuitionGenderPref: params.tuition.genderPreference,
    tuitionNotes: params.tuition.notes.slice(0, 600),
    message: params.message.trim().slice(0, 500),
    status: 'pending' as const,
    tutorPhoneShared: '',
    guardianPhoneShared: '',
    guardianAddressShared: '',
    acceptedAtMs: 0,
    contactWindowUntilMs: 0,
    contactConfirmed: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    // 1. Master ledger for admin
    batch.set(doc(db, 'applications', id), appPayload);
    // 2. Tutor's own application history
    batch.set(doc(db, 'tutor_applications', params.tutor.uid, 'items', id), appPayload);
    // 3. Guardian's incoming applications
    batch.set(doc(db, 'guardian_applications', gKey, 'items', id), appPayload);
    // 4. Real-time notification for the guardian
    batch.set(doc(db, 'guardian_notifications', gKey, 'items', notifId), {
      id: notifId,
      guardianPhoneKey: gKey,
      tuitionId: params.tuition.id,
      tuitionTitle: params.tuition.title.slice(0, 140),
      applicationId: id,
      tutorName: params.tutor.name.slice(0, 100),
      tutorYear: params.tutor.year.slice(0, 40),
      tutorCourse: params.tutor.course.slice(0, 60),
      type: 'new_application',
      read: false,
      createdAt: serverTimestamp(),
    });
    // 5. Lock tutor for 24h cooldown
    batch.update(doc(db, 'tutors', params.tutor.uid), {
      cooldownUntilMs,
      activeApplicationId: id,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { id, cooldownUntilMs };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `applications/${id}`);
  }
}

export async function fetchTutorApplications(tutorId: string): Promise<TuitionApplication[]> {
  try {
    const q = query(collection(db, 'tutor_applications', tutorId, 'items'), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as TuitionApplication;
        return { ...data, createdAtMs: toMillis(data.createdAt) };
      })
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `tutor_applications/${tutorId}/items`);
  }
}

export async function fetchGuardianApplicationsByPhoneKey(
  phoneKey: string
): Promise<TuitionApplication[]> {
  try {
    const q = query(collection(db, 'guardian_applications', phoneKey, 'items'), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as TuitionApplication;
        return { ...data, createdAtMs: toMillis(data.createdAt) };
      })
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `guardian_applications/${phoneKey}/items`);
  }
}

export async function fetchGuardianApplicationById(
  phoneKey: string,
  applicationId: string
): Promise<TuitionApplication | null> {
  try {
    const snap = await getDoc(doc(db, 'guardian_applications', phoneKey, 'items', applicationId));
    if (!snap.exists()) return null;
    const data = snap.data() as TuitionApplication;
    return { ...data, createdAtMs: toMillis(data.createdAt) };
  } catch (error) {
    console.warn('Application deep-link fetch failed:', error);
    return null;
  }
}

export function subscribeGuardianNotifications(
  phoneKey: string,
  onData: (items: GuardianNotification[]) => void
): () => void {
  const path = `guardian_notifications/${phoneKey}/items`;
  const q = query(collection(db, 'guardian_notifications', phoneKey, 'items'), limit(30));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => {
          const data = d.data() as GuardianNotification;
          return { ...data, createdAtMs: toMillis(data.createdAt) };
        })
        .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function markGuardianNotificationsRead(
  phoneKey: string,
  unreadIds: string[]
): Promise<void> {
  if (unreadIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const id of unreadIds.slice(0, 30)) {
      batch.update(doc(db, 'guardian_notifications', phoneKey, 'items', id), { read: true });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `guardian_notifications/${phoneKey}/items`);
  }
}

export async function fetchAllApplicationsAdmin(): Promise<TuitionApplication[]> {
  try {
    const q = query(collection(db, 'applications'), limit(80));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data() as TuitionApplication;
        return { ...data, createdAtMs: toMillis(data.createdAt) };
      })
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'applications');
  }
}

export async function respondToApplication(
  application: TuitionApplication,
  decision: Extract<ApplicationStatus, 'accepted' | 'declined'>,
  guardianContact?: { phone: string; fullAddress: string }
): Promise<void> {
  const gKey = application.guardianPhoneKey;
  try {
    let gPhone = guardianContact?.phone ?? '';
    let gAddress = guardianContact?.fullAddress ?? '';
    let tPhone = '';

    if (decision === 'accepted') {
      const lookups: Promise<void>[] = [];
      if (!gPhone) {
        lookups.push(
          getDoc(doc(db, 'guardian_tuitions', gKey, 'posts', application.tuitionId)).then(
            (postSnap) => {
              if (postSnap.exists()) {
                const postData = postSnap.data() as GuardianTuitionRecord;
                gPhone = postData.guardianPhone;
                gAddress = postData.fullAddress;
              }
            }
          )
        );
      }
      // Reveal the tutor's registered mobile number ONLY upon acceptance
      lookups.push(
        getDoc(doc(db, 'tutor_documents', application.tutorId))
          .then((docSnap) => {
            if (docSnap.exists()) {
              const docData = docSnap.data() as TutorDocument;
              tPhone = normalizeBdPhone(docData.phone ?? '').slice(0, 32);
            }
          })
          .catch(() => undefined)
      );
      await Promise.all(lookups);
    }

    const nowMs = Date.now();
    const contactWindowUntilMs = nowMs + COOLDOWN_MS;

    const appUpdate =
      decision === 'accepted'
        ? {
            status: 'accepted' as const,
            tutorPhoneShared: tPhone,
            guardianPhoneShared: gPhone.slice(0, 32),
            guardianAddressShared: gAddress.slice(0, 240),
            acceptedAtMs: nowMs,
            contactWindowUntilMs,
            contactConfirmed: false,
            updatedAt: serverTimestamp(),
          }
        : {
            status: 'declined' as const,
            tutorPhoneShared: '',
            guardianPhoneShared: '',
            guardianAddressShared: '',
            acceptedAtMs: 0,
            contactWindowUntilMs: 0,
            contactConfirmed: false,
            updatedAt: serverTimestamp(),
          };

    const batch = writeBatch(db);
    batch.update(doc(db, 'applications', application.id), appUpdate);
    batch.update(doc(db, 'tutor_applications', application.tutorId, 'items', application.id), appUpdate);
    batch.update(doc(db, 'guardian_applications', gKey, 'items', application.id), appUpdate);

    if (decision === 'accepted') {
      const tuitionMatchPatch = {
        status: 'matched' as const,
        acceptedTutorId: application.tutorId,
        contactWindowUntilMs,
        contactConfirmed: false,
        updatedAt: serverTimestamp(),
      };
      batch.update(doc(db, 'tuitions', application.tuitionId), tuitionMatchPatch);
      batch.update(
        doc(db, 'guardian_tuitions', gKey, 'posts', application.tuitionId),
        tuitionMatchPatch
      );
    } else {
      // Immediately reset tutor cooldown when declined
      batch.update(doc(db, 'tutors', application.tutorId), {
        cooldownUntilMs: 0,
        activeApplicationId: '',
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `applications/${application.id}`);
  }
}

export async function confirmApplicationContact(application: TuitionApplication): Promise<void> {
  const gKey = application.guardianPhoneKey;
  const appPatch = {
    contactConfirmed: true,
    updatedAt: serverTimestamp(),
  };
  const tuitionPatch = {
    contactConfirmed: true,
    contactWindowUntilMs: 0,
    updatedAt: serverTimestamp(),
  };
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'applications', application.id), appPatch);
    batch.update(doc(db, 'tutor_applications', application.tutorId, 'items', application.id), appPatch);
    batch.update(doc(db, 'guardian_applications', gKey, 'items', application.id), appPatch);
    batch.update(doc(db, 'tuitions', application.tuitionId), tuitionPatch);
    batch.update(doc(db, 'guardian_tuitions', gKey, 'posts', application.tuitionId), tuitionPatch);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `applications/${application.id}`);
  }
}

export async function shareTutorPhoneOnAcceptedApp(
  application: TuitionApplication,
  phone: string
): Promise<void> {
  const safePhone = normalizeBdPhone(phone).slice(0, 32);
  const patch = {
    tutorPhoneShared: safePhone,
    updatedAt: serverTimestamp(),
  };
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'applications', application.id), patch);
    batch.update(doc(db, 'tutor_applications', application.tutorId, 'items', application.id), patch);
    batch.update(
      doc(db, 'guardian_applications', application.guardianPhoneKey, 'items', application.id),
      patch
    );
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `applications/${application.id}`);
  }
}

export async function deleteTutorAdmin(tutorId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'tutors', tutorId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `tutors/${tutorId}`);
  }
}
