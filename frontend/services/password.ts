export interface PasswordRule { label: string; ok: boolean }

/** The password rules shown on sign-up and change password. */
export function passwordRules(password: string, email = ''): PasswordRule[] {
  const name = email.split('@')[0]?.toLowerCase() ?? '';
  return [
    { label: 'At least 8 characters', ok: password.length >= 8 },
    { label: 'An uppercase letter (A-Z)', ok: /[A-Z]/.test(password) },
    { label: 'A lowercase letter (a-z)', ok: /[a-z]/.test(password) },
    { label: 'A number (0-9)', ok: /\d/.test(password) },
    { label: 'A symbol (e.g. ! @ # $)', ok: /[^A-Za-z0-9\s]/.test(password) },
    { label: 'Does not contain your email name', ok: name.length < 3 || !password.toLowerCase().includes(name) },
  ];
}

export const passwordIsStrong = (password: string, email = '') =>
  password.length <= 128 && passwordRules(password, email).every((r) => r.ok);

export const emailLooksValid = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

const COMMON_DOMAINS = [
  'gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com', 'live.com',
  'aol.com', 'protonmail.com', 'mail.com', 'yahoo.co.za', 'webmail.co.za', 'mweb.co.za', 'ymail.com',
];

function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** "ng@gmai.com" -> "ng@gmail.com". Returns null when the domain looks fine. */
export function suggestEmailFix(email: string): string | null {
  const [user, domain] = email.trim().toLowerCase().split('@');
  if (!user || !domain || COMMON_DOMAINS.includes(domain)) return null;
  let best: string | null = null;
  let bestDist = 3;
  for (const d of COMMON_DOMAINS) {
    const dist = distance(domain, d);
    if (dist < bestDist) { best = d; bestDist = dist; }
  }
  return best && bestDist <= 2 ? `${email.trim().split('@')[0]}@${best}` : null;
}
