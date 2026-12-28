import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COOLDOWN_MS,
  buildApplicationShareUrl,
  buildTuitionShareUrl,
  computeCooldownState,
  detectTripleClick,
  formatRemainingTime,
  getVisibleTuitionsForTutor,
  isAuthorizedAdminEmail,
  isContactWindowExpired,
  isTuitionAvailableForApply,
  isValidBdPhone,
  maskPhoneUntilAccepted,
  normalizeBdPhone,
  parseDeepLinkParams,
  toTelHref,
  validateTuitionPostInput,
  validateTutorProfileInput,
} from './rules';
import {
  computePhoneKey,
  constantTimeEqual,
  derivePinHash,
  generateSalt,
  isValidPin,
} from './cryptoAuth';

test('locks tutor for 24 hours immediately after applying', () => {
  const now = 1_000_000_000;
  const state = computeCooldownState(
    [{ id: 'app-1', status: 'pending', createdAtMs: now - 60_000 }],
    0,
    now
  );
  assert.equal(state.locked, true);
  assert.equal(state.reason, 'active_24h');
  assert.equal(state.remainingMs, COOLDOWN_MS - 60_000);
});

test('auto-resets cooldown after 24 hours have passed', () => {
  const now = 2_000_000_000;
  const state = computeCooldownState(
    [{ id: 'app-1', status: 'pending', createdAtMs: now - COOLDOWN_MS - 1_000 }],
    now - 1_000,
    now
  );
  assert.equal(state.locked, false);
  assert.equal(state.remainingMs, 0);
  assert.equal(state.reason, 'ready');
});

test('immediately unlocks tutor when guardian declines the latest application', () => {
  const now = 3_000_000_000;
  const state = computeCooldownState(
    [{ id: 'app-2', status: 'declined', createdAtMs: now - 10_000 }],
    now + COOLDOWN_MS,
    now
  );
  assert.equal(state.locked, false);
  assert.equal(state.remainingMs, 0);
  assert.equal(state.reason, 'declined_reset');
});

test('masks phone number until guardian accepts application', () => {
  assert.equal(maskPhoneUntilAccepted('01712345678', false), '•••••••••••');
  assert.equal(maskPhoneUntilAccepted('01712345678', true), '01712345678');
});

test('formats countdown timer in HH:MM:SS', () => {
  assert.equal(formatRemainingTime(3661_000), '01:01:01');
  assert.equal(formatRemainingTime(0), '00:00:00');
});

test('detects triple click on copyright mark within window', () => {
  const c1 = detectTripleClick([], 1000);
  assert.equal(c1.triggered, false);
  const c2 = detectTripleClick(c1.timestamps, 1250);
  assert.equal(c2.triggered, false);
  const c3 = detectTripleClick(c2.timestamps, 1500);
  assert.equal(c3.triggered, true);
  assert.equal(c3.timestamps.length, 0);

  const slow = detectTripleClick([1000, 1200], 3000);
  assert.equal(slow.triggered, false);
  assert.equal(slow.timestamps.length, 1);
});

test('validates Bangladesh mobile numbers and admin email verification', () => {
  assert.equal(normalizeBdPhone('+880 1712-345678'), '01712345678');
  assert.equal(isValidBdPhone('01812345678'), true);
  assert.equal(isValidBdPhone('01112345678'), false);
  assert.equal(isAuthorizedAdminEmail('dontofahim@gmail.com', false), false);
  assert.equal(isAuthorizedAdminEmail('dontofahim@gmail.com', true), true);
  assert.equal(isAuthorizedAdminEmail('fahiim.shahriiar@gmail.com', true), true);
  assert.equal(isAuthorizedAdminEmail('other@gmail.com', true), false);
});

test('validates tutor PIN and PBKDF2 hashing', async () => {
  assert.equal(isValidPin('123'), false);
  assert.equal(isValidPin('1234'), true);
  assert.equal(isValidPin('123456'), true);
  assert.equal(isValidPin('1234567'), false);
  assert.equal(isValidPin('12ab'), false);

  const tKey = await computePhoneKey('01712345678', 't');
  const gKey = await computePhoneKey('01712345678', 'g');
  assert.match(tKey, /^t_[a-f0-9]{32}$/);
  assert.match(gKey, /^g_[a-f0-9]{32}$/);
  assert.notEqual(tKey, gKey);

  const salt = generateSalt();
  const h1 = await derivePinHash('01712345678', '4567', salt);
  const h2 = await derivePinHash('+880 1712-345678', '4567', salt);
  const h3 = await derivePinHash('01712345678', '9999', salt);
  assert.equal(constantTimeEqual(h1, h2), true);
  assert.equal(constantTimeEqual(h1, h3), false);
});

test('requires mandatory Student ID and NID proof on tutor profile', () => {
  const missingDocs = validateTutorProfileInput(
    {
      name: 'Mahmud Hasan',
      phone: '01712345678',
      year: '3rd Year',
      batch: 'CMC-62',
      course: 'MBBS',
      subjects: ['Biology'],
      experience: '3 years teaching HSC Science in Chattogram',
      birthYear: 2002,
      studentIdImage: '',
      nidImage: '',
    },
    'en'
  );
  assert.equal(missingDocs.valid, false);
  assert.ok(missingDocs.errors.studentIdImage);
  assert.ok(missingDocs.errors.nidImage);

  const valid = validateTutorProfileInput(
    {
      name: 'Mahmud Hasan',
      phone: '01712345678',
      year: '3rd Year',
      batch: 'CMC-62',
      course: 'MBBS',
      subjects: ['Biology'],
      experience: '3 years teaching HSC Science in Chattogram',
      birthYear: 2002,
      studentIdImage: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD',
      nidImage: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD',
    },
    'bn'
  );
  assert.equal(valid.valid, true);
});

test('validates tuition post input boundaries', () => {
  const invalid = validateTuitionPostInput(
    {
      title: 'Hi',
      studentClass: '',
      curriculum: 'Bangla Version',
      subjects: [],
      area: 'Panchlaish',
      daysPerWeek: 9,
      salary: 100,
      guardianPhone: '12345',
    },
    'en'
  );
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.title);
  assert.ok(invalid.errors.subjects);
  assert.ok(invalid.errors.daysPerWeek);
  assert.ok(invalid.errors.salary);
  assert.ok(invalid.errors.guardianPhone);
});

test('re-opens matched tuition after 24h when contact is not confirmed', () => {
  const now = 5_000_000_000;
  assert.equal(
    isTuitionAvailableForApply({ id: 't1', status: 'open' }, now),
    true
  );
  assert.equal(
    isTuitionAvailableForApply(
      { id: 't2', status: 'matched', contactConfirmed: false, contactWindowUntilMs: now + 60_000 },
      now
    ),
    false
  );
  assert.equal(
    isTuitionAvailableForApply(
      { id: 't3', status: 'matched', contactConfirmed: false, contactWindowUntilMs: now - 1_000 },
      now
    ),
    true
  );
  assert.equal(
    isTuitionAvailableForApply(
      { id: 't4', status: 'matched', contactConfirmed: true, contactWindowUntilMs: now - 1_000 },
      now
    ),
    false
  );
  assert.equal(
    isContactWindowExpired(
      { status: 'accepted', contactConfirmed: false, contactWindowUntilMs: now - 500 },
      now
    ),
    true
  );
  assert.equal(
    isContactWindowExpired(
      { status: 'accepted', contactConfirmed: true, contactWindowUntilMs: now - 500 },
      now
    ),
    false
  );
});

test('hides declined tuitions from the declined tutor while keeping others visible', () => {
  const now = 6_000_000_000;
  const tuitions = [
    { id: 'job-1', status: 'open' as const },
    { id: 'job-2', status: 'open' as const },
    { id: 'job-3', status: 'matched' as const, contactConfirmed: false, contactWindowUntilMs: now - 1 },
  ];
  const visible = getVisibleTuitionsForTutor(
    tuitions,
    [{ tuitionId: 'job-1', status: 'declined' }],
    now
  );
  assert.deepEqual(
    visible.map((j) => j.id),
    ['job-2', 'job-3']
  );
});

test('builds safe tel: href links from BD phone numbers', () => {
  assert.equal(toTelHref('01712345678'), 'tel:+8801712345678');
  assert.equal(toTelHref('+880 1812-345678'), 'tel:+8801812345678');
  assert.equal(toTelHref('invalid'), '');
});

test('builds and sanitizes shareable tuition and application deep links', () => {
  assert.equal(
    buildTuitionShareUrl('tuition_123_abc'),
    'https://cmc-tutors.vercel.app/?tuition=tuition_123_abc'
  );
  const gKey = 'g_0123456789abcdef0123456789abcdef';
  assert.equal(
    buildApplicationShareUrl('app_99_xyz', gKey),
    `https://cmc-tutors.vercel.app/?app=app_99_xyz&g=${gKey}`
  );
  assert.deepEqual(
    parseDeepLinkParams(`?tuition=tuition_123_abc&app=app_99_xyz&g=${gKey}`),
    {
      tuitionId: 'tuition_123_abc',
      applicationId: 'app_99_xyz',
      guardianPhoneKey: gKey,
    }
  );
  // Reject malformed / injection attempts
  assert.deepEqual(
    parseDeepLinkParams('?tuition=<script>&app=a/b&g=badkey'),
    {
      tuitionId: null,
      applicationId: null,
      guardianPhoneKey: null,
    }
  );
});


