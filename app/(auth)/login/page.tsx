import { LoginForm } from '@/components/auth/login-form';
import { BrandAuthShell } from '@/components/auth/brand-auth-shell';

export default function LoginPage() {
  return (
    <BrandAuthShell>
      <LoginForm />
    </BrandAuthShell>
  );
}
