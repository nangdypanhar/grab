import { useNavigate, useSearchParams } from 'react-router';
import { paths, usePageTitle } from '@/shared/lib/index.js';
import { AcceptInvitation, ResetPassword } from '@/features/identity/index.js';

export function ResetPasswordScreen() {
  usePageTitle('New password');
  const [params] = useSearchParams();
  return <ResetPassword token={params.get('token') ?? ''} />;
}

export function InvitationScreen() {
  usePageTitle('Invitation');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  return (
    <AcceptInvitation
      token={params.get('token') ?? ''}
      onDone={() =>
        navigate(paths.reviewer.home, { replace: true, viewTransition: true })
      }
    />
  );
}
