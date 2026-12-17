// 회사 대표가 2단계 인증 등록을 "나중에 하기"로 미뤘다는 표시 (2026-12-17). 브라우저 쿠키라서 7일 뒤 다시 안내한다.
// 아직 인증 앱을 등록하지 않은 회사 대표에게만 통한다. 등록한 사람은 계속 6자리 숫자를 묻고, 관리자는 미룰 수 없다.
export const MFA_SKIP_COOKIE = 'collapia-mfa-skip';
export const MFA_SKIP_DAYS = 7;
