import { COLLABORATION_MOCK_DAY, REVIEW_WINDOW_DAYS, type Collaboration } from '../model/types';

export function approvedCount(collaboration: Collaboration) {
  return collaboration.steps.filter((step) => step.status === 'approved').length;
}

// 모든 단계가 승인돼야 "활동 시작"을 누를 수 있다.
export function canStartActivity(collaboration: Collaboration) {
  return (
    collaboration.form === 'long' &&
    collaboration.stage !== 'active' &&
    collaboration.stage !== 'ended' &&
    collaboration.steps.length > 0 &&
    collaboration.steps.every((step) => step.status === 'approved')
  );
}

// 필수 단계를 모두 제출하면 자동으로 "회사 확인"(확인 대기)이다.
export function deriveStage(collaboration: Collaboration): Collaboration['stage'] {
  if (collaboration.stage === 'active' || collaboration.stage === 'ended')
    return collaboration.stage;
  if (collaboration.form === 'single') return 'active';
  const allSubmitted = collaboration.steps.every(
    (step) => step.status !== 'todo' && step.status !== 'revision',
  );
  return allSubmitted ? 'review' : 'warmup';
}

// 후기는 활동 중이거나 종료 후 14일 안에 쓸 수 있다 (policy/feedback-and-reviews).
export function canWriteReview(collaboration: Collaboration) {
  if (collaboration.reviewed) return false;
  if (collaboration.stage === 'active') return true;
  if (collaboration.stage !== 'ended' || !collaboration.endedOn) return false;
  const elapsed =
    (Date.parse(`${COLLABORATION_MOCK_DAY}T00:00:00Z`) -
      Date.parse(`${collaboration.endedOn}T00:00:00Z`)) /
    86_400_000;
  return elapsed <= REVIEW_WINDOW_DAYS;
}
