export type Language = 'bn' | 'en';
export type ThemeMode = 'light' | 'dark';
export type UserRole = 'tutor' | 'guardian';
export type Gender = 'male' | 'female';
export type GenderPreference = 'any' | 'male' | 'female';
export type VerificationStatus = 'pending' | 'approved' | 'rejected';
export type TuitionStatus = 'open' | 'matched' | 'closed';
export type ApplicationStatus = 'pending' | 'accepted' | 'declined';

export type AppView =
  | 'home'
  | 'tuitions'
  | 'guardian'
  | 'tutor'
  | 'admin'
  | 'deploy';

export interface TutorSession {
  uid: string;
  phoneKey: string;
  name: string;
}

export interface TutorAuthRecord {
  phoneKey: string;
  tutorId: string;
  name: string;
  salt: string;
  pinHash: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GuardianSession {
  phoneKey: string;
  phone: string;
  name: string;
}

export interface GuardianAuthRecord {
  phoneKey: string;
  name: string;
  salt: string;
  pinHash: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TutorProfile {
  uid: string;
  name: string;
  college: 'Chittagong Medical College';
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
  verified: boolean;
  verificationStatus: VerificationStatus;
  hasDocuments: boolean;
  cooldownUntilMs: number;
  activeApplicationId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TutorDocument {
  uid: string;
  phone: string;
  birthYear: number;
  studentIdImage: string;
  nidImage: string;
  updatedAt?: unknown;
}

export interface TuitionPost {
  id: string;
  guardianPhoneKey: string;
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
  status: TuitionStatus;
  acceptedTutorId: string;
  contactWindowUntilMs?: number;
  contactConfirmed?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtMs?: number;
}

export interface GuardianTuitionRecord extends TuitionPost {
  guardianPhone: string;
  fullAddress: string;
}

export interface TuitionApplication {
  id: string;
  tuitionId: string;
  tuitionTitle: string;
  guardianPhoneKey: string;
  tutorId: string;
  tutorName: string;
  tutorYear: string;
  tutorBatch: string;
  tutorCourse: string;
  tutorSubjects: string[];
  tutorExperience: string;
  tutorBio: string;
  tutorPhotoUrl: string;
  tutorGender: Gender;
  tutorVerified: boolean;
  tutorPreferredAreas?: string[];
  tutorExpectedSalary?: number;
  tuitionClass?: string;
  tuitionCurriculum?: string;
  tuitionSubjects?: string[];
  tuitionArea?: string;
  tuitionAddressHint?: string;
  tuitionDaysPerWeek?: number;
  tuitionDuration?: string;
  tuitionSalary?: number;
  tuitionGenderPref?: GenderPreference;
  tuitionNotes?: string;
  message: string;
  status: ApplicationStatus;
  tutorPhoneShared: string;
  guardianPhoneShared: string;
  guardianAddressShared: string;
  acceptedAtMs?: number;
  contactWindowUntilMs?: number;
  contactConfirmed?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  createdAtMs?: number;
}

export interface GuardianNotification {
  id: string;
  guardianPhoneKey: string;
  tuitionId: string;
  tuitionTitle: string;
  applicationId: string;
  tutorName: string;
  tutorYear: string;
  tutorCourse: string;
  type: 'new_application';
  read: boolean;
  createdAt?: unknown;
  createdAtMs?: number;
}
