import { z } from 'zod';

export const INVITE_ID_PATTERN = /^[a-z0-9_]{3,30}$/i;

export function validateInviteTarget(to: string): 'required' | 'invalid' | null {
  const value = to.trim();
  if (value === '') return 'required';
  if (z.email().safeParse(value).success || INVITE_ID_PATTERN.test(value)) return null;
  return 'invalid';
}
