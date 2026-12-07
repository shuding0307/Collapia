import { PreRegisterShell } from '@/widgets/pre-register-shell';
import { BrandPreRegister } from '@/features/pre-register-brand';

// 기업 파트너 사전 신청 화면. 틀은 정적으로 그리고 폼만 클라이언트에서 움직인다.
export function PreRegisterBrandPage() {
  return (
    <PreRegisterShell role="brand">
      <BrandPreRegister />
    </PreRegisterShell>
  );
}
