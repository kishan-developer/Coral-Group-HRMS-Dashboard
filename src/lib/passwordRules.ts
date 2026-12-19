export interface PasswordRuleItem {
  id: 'minLength' | 'uppercase' | 'lowercase' | 'number' | 'special';
  label: string;
  test: (password: string) => boolean;
}

export const PASSWORD_RULES: PasswordRuleItem[] = [
  {
    id: 'minLength',
    label: 'At least 8 characters',
    test: (p) => p.length >= 8,
  },
  {
    id: 'uppercase',
    label: 'At least one uppercase letter (A-Z)',
    test: (p) => /[A-Z]/.test(p),
  },
  {
    id: 'lowercase',
    label: 'At least one lowercase letter (a-z)',
    test: (p) => /[a-z]/.test(p),
  },
  {
    id: 'number',
    label: 'At least one number (0-9)',
    test: (p) => /[0-9]/.test(p),
  },
  {
    id: 'special',
    label: 'At least one special character (!@#$%^&*)',
    test: (p) => /[!@#$%^&*(),.?":{}|<>]/.test(p),
  },
];

export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
  checks: Record<PasswordRuleItem['id'], boolean>;
  passwordsMatch: boolean;
  score: number; // 0 - 5
  strengthLabel: 'Not Entered' | 'Weak' | 'Fair' | 'Good' | 'Strong';
}

export function validatePassword(
  password: string,
  confirmPassword?: string
): PasswordValidationResult {
  const checks = {
    minLength: PASSWORD_RULES[0].test(password),
    uppercase: PASSWORD_RULES[1].test(password),
    lowercase: PASSWORD_RULES[2].test(password),
    number: PASSWORD_RULES[3].test(password),
    special: PASSWORD_RULES[4].test(password),
  };

  const errors: string[] = [];
  if (!checks.minLength) errors.push('Password must be at least 8 characters long');
  if (!checks.uppercase) errors.push('Password must contain at least one uppercase letter');
  if (!checks.lowercase) errors.push('Password must contain at least one lowercase letter');
  if (!checks.number) errors.push('Password must contain at least one number');
  if (!checks.special) errors.push('Password must contain at least one special character');

  const passwordsMatch =
    confirmPassword === undefined
      ? true
      : password.length > 0 && password === confirmPassword;

  if (confirmPassword !== undefined && !passwordsMatch) {
    errors.push('Passwords do not match');
  }

  const score = Object.values(checks).filter(Boolean).length;
  let strengthLabel: PasswordValidationResult['strengthLabel'] = 'Not Entered';
  if (password.length > 0) {
    if (score <= 2) strengthLabel = 'Weak';
    else if (score === 3) strengthLabel = 'Fair';
    else if (score === 4) strengthLabel = 'Good';
    else strengthLabel = 'Strong';
  }

  return {
    isValid: errors.length === 0,
    errors,
    checks,
    passwordsMatch,
    score,
    strengthLabel,
  };
}
