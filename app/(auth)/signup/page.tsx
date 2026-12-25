import { SignupForm } from '@/components/auth/signup-form';
import { BrandAuthShell } from '@/components/auth/brand-auth-shell';

export default function SignupPage() {
  return (
    <BrandAuthShell signup>
      <SignupForm />
    </BrandAuthShell>
  );
}
