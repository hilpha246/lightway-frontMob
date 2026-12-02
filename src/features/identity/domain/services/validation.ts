export type ValidationIssue = "INVALID_EMAIL" | "WEAK_PASSWORD" | "INVALID_NAME";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 8;
const NAME_MAX_LENGTH = 80;

export function checkEmail(value: string): ValidationIssue | null {
  return EMAIL_PATTERN.test(value.trim()) ? null : "INVALID_EMAIL";
}

export function checkPassword(value: string): ValidationIssue | null {
  return value.length >= PASSWORD_MIN_LENGTH ? null : "WEAK_PASSWORD";
}

export function checkName(value: string): ValidationIssue | null {
  const length = value.trim().length;
  return length >= 1 && length <= NAME_MAX_LENGTH ? null : "INVALID_NAME";
}
