import { PreRegisterShell } from '@/widgets/pre-register-shell';
import { CreatorPreRegister } from '@/features/pre-register-creator';

// 크리에이터 사전 신청 화면. 틀은 정적으로 그리고 폼만 클라이언트에서 움직인다.
export function PreRegisterCreatorPage() {
  return (
    <PreRegisterShell role="creator">
      <CreatorPreRegister />
    </PreRegisterShell>
  );
}
