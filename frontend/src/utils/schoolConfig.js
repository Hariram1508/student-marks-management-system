export const EXAM_TERMS = [
  'Unit Test 1',
  'Quarterly',
  'Half-Yearly',
  'Annual',
];

export const SCHOOL_CLASS_SUGGESTIONS = [
  'LKG',
  'UKG',
  ...Array.from({ length: 12 }, (_, idx) => idx + 1).flatMap((grade) => [
    `${grade}A`,
    `${grade}B`,
    `${grade}C`,
  ]),
];

export function getSuggestedSubjects(className) {
  const text = String(className || '').toUpperCase();
  const match = text.match(/\d+/);
  const grade = match ? Number(match[0]) : 0;

  if (text.includes('LKG') || text.includes('UKG')) {
    return ['Tamil', 'English', 'Mathematics', 'EVS', 'Rhymes'];
  }
  if (grade >= 1 && grade <= 5) {
    return ['Tamil', 'English', 'Mathematics', 'EVS', 'Computer'];
  }
  if (grade >= 6 && grade <= 10) {
    return ['Tamil', 'English', 'Mathematics', 'Science', 'Social Science'];
  }
  if (grade >= 11 && grade <= 12) {
    return ['Tamil', 'English', 'Mathematics', 'Physics', 'Chemistry', 'Computer Science'];
  }
  return ['Tamil', 'English', 'Mathematics', 'Science', 'Social Science'];
}

export const DEFAULT_SCHOOL_CONFIG = {
  schoolName: 'Sunrise Matriculation School',
  tagline: 'Excellence in Education & Character',
  address: 'Chennai, Tamil Nadu',
  academicYear: '2026–2027',
  principalName: 'Dr. R. Kavitha',
  passMark: 40,
};

const STORAGE_KEY = 'smms-school-config';

export function getSchoolConfig() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SCHOOL_CONFIG };
    const parsed = JSON.parse(raw);
    const passMarkNum = Number(parsed.passMark);
    return {
      schoolName: String(parsed.schoolName || DEFAULT_SCHOOL_CONFIG.schoolName).trim() || DEFAULT_SCHOOL_CONFIG.schoolName,
      tagline: String(parsed.tagline ?? DEFAULT_SCHOOL_CONFIG.tagline).trim(),
      address: String(parsed.address ?? DEFAULT_SCHOOL_CONFIG.address).trim(),
      academicYear: String(parsed.academicYear || DEFAULT_SCHOOL_CONFIG.academicYear).trim() || DEFAULT_SCHOOL_CONFIG.academicYear,
      principalName: String(parsed.principalName ?? DEFAULT_SCHOOL_CONFIG.principalName).trim(),
      passMark: Number.isFinite(passMarkNum) && passMarkNum >= 1 && passMarkNum <= 100
        ? Math.round(passMarkNum)
        : DEFAULT_SCHOOL_CONFIG.passMark,
    };
  } catch (_) {
    return { ...DEFAULT_SCHOOL_CONFIG };
  }
}

export function saveSchoolConfig(config) {
  const clean = {
    schoolName: String(config.schoolName || DEFAULT_SCHOOL_CONFIG.schoolName).trim() || DEFAULT_SCHOOL_CONFIG.schoolName,
    tagline: String(config.tagline || '').trim(),
    address: String(config.address || '').trim(),
    academicYear: String(config.academicYear || DEFAULT_SCHOOL_CONFIG.academicYear).trim() || DEFAULT_SCHOOL_CONFIG.academicYear,
    principalName: String(config.principalName || '').trim(),
    passMark: Math.min(100, Math.max(1, Math.round(Number(config.passMark) || DEFAULT_SCHOOL_CONFIG.passMark))),
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    window.dispatchEvent(new Event('smms-school-config-updated'));
  } catch (_) {
    // Ignore storage errors
  }
  return clean;
}
