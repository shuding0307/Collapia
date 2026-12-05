'use client';

import { createContext, useContext } from 'react';

import { EMPTY_APPLICATION_INPUT, type ApplicationInput } from './application-input';

interface ApplyFormValue {
  /** 처음에는 비어 있고, 제출이 실패하면 방금 낸 값 (폼이 비워지지 않게 다시 채운다) */
  initial: ApplicationInput;
  fieldErrors: Record<string, string>;
}

export const ApplyFormContext = createContext<ApplyFormValue>({
  initial: EMPTY_APPLICATION_INPUT,
  fieldErrors: {},
});

export function useApplyForm() {
  return useContext(ApplyFormContext);
}
