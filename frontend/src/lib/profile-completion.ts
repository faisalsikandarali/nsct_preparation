export interface ProfileCompletionResult {
  percent: number;
  completedCount: number;
  totalCount: number;
  missingFields: string[];
  isComplete: boolean;
}

export function computeProfileCompletion(profile: {
  name?: string | null;
  email?: string | null;
  semester?: string | null;
  university?: string | null;
}): ProfileCompletionResult {
  const checks = [
    { label: 'Full Name', ok: Boolean(profile.name && profile.name.trim().length >= 2) },
    { label: 'Email Address', ok: Boolean(profile.email && profile.email.trim().includes('@')) },
    { label: 'Semester', ok: Boolean(profile.semester && profile.semester.trim().length >= 1) },
    { label: 'University', ok: Boolean(profile.university && profile.university.trim().length >= 2) },
  ];

  const completedCount = checks.filter((c) => c.ok).length;
  const totalCount = checks.length;
  const percent = Math.round((completedCount / totalCount) * 100);
  const missingFields = checks.filter((c) => !c.ok).map((c) => c.label);

  return {
    percent,
    completedCount,
    totalCount,
    missingFields,
    isComplete: completedCount === totalCount,
  };
}
