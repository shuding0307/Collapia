// 후기 최대 500자 (DB reviews.body)
export const REVIEW_BODY_MAX = 500;
export const PAYMENT_ANSWERS = ['received', 'pending', 'not_received'] as const;
export type PaymentAnswer = (typeof PAYMENT_ANSWERS)[number];
