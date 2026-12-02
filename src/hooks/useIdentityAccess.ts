import { useAuth } from '../context/AuthContext';
export default function useIdentityAccess() {
  const { user } = useAuth();
  const admin = ['ADMIN', 'SUPER_ADMIN'].includes(user?.role?.name || '');
  const permissions = user?.role?.permissions || [];
  return { canReadIdentity: admin || permissions.some((p) => p.name === 'identity.read'),
    canManageIdentity: admin || permissions.some((p) => p.name === 'identity.manage') };
}
