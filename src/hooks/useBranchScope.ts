import { useEffect, useRef, useState } from 'react';
import { useLocation as useRouteLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { selectBranchAsync } from '../store/authSlice';
import {
  selectUser,
  selectAssignedBranches,
  selectUserLocationCode,
  selectIsAdmin,
} from '../store/selectors';
import { useLocation } from './useLocation';

function normalizeCode(code?: string | null): string {
  return (code || '').trim().toUpperCase();
}

/**
 * Keeps the JWT branch scope in sync with the URL page code (e.g. /MOO0001/dashboard).
 * Re-issues a scoped token via /auth/select-branch when the URL page differs from the token.
 */
export function useBranchScope() {
  const { branchCode } = useParams<{ branchCode: string }>();
  const { key: routeKey } = useRouteLocation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { applySessionUser } = useAuth();
  const user = useAppSelector(selectUser);
  const assignedBranches = useAppSelector(selectAssignedBranches);
  const tokenLocationCode = useAppSelector(selectUserLocationCode);
  const isAdmin = useAppSelector(selectIsAdmin);
  const { getAllLocations } = useLocation();

  const [ready, setReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const syncKeyRef = useRef<string | null>(null);
  const alignedRouteRef = useRef<string | null>(null);

  useEffect(() => {
    if (!branchCode || !user) {
      setReady(true);
      setSyncing(false);
      return;
    }

    const urlCode = normalizeCode(branchCode);
    const tokenCode = normalizeCode(tokenLocationCode);

    if (urlCode === tokenCode) {
      alignedRouteRef.current = routeKey;
      setReady(true);
      setSyncing(false);
      setError(null);
      syncKeyRef.current = null;
      return;
    }

    // The header commits the new token before navigating. Keep this old
    // route blocked until navigation instead of restoring its previous scope.
    if (alignedRouteRef.current === routeKey) return;

    const syncKey = `${user.id}:${routeKey}:${urlCode}`;
    if (syncKeyRef.current === syncKey) return;
    syncKeyRef.current = syncKey;

    setReady(false);
    setSyncing(true);
    setError(null);

    const branches = assignedBranches.length > 0 ? assignedBranches : user.assignedBranches || [];
    const match = branches.find((b) => normalizeCode(b.locationCode) === urlCode);

    const syncWithBranchId = (branchId: string) =>
      dispatch(selectBranchAsync({ branchId, mode: 'branch' }))
        .unwrap()
        .then(({ user: nextUser }) => {
          applySessionUser(nextUser);
          setReady(true);
          setError(null);
        })
        .catch((err: unknown) => {
          setError(typeof err === 'string' ? err : 'Could not switch to this page');
          setReady(true);
        })
        .finally(() => {
          setSyncing(false);
        });

    if (match) {
      syncWithBranchId(match.locationId);
      return;
    }

    if (!isAdmin) {
      // Staff never work in a branch they are not assigned to. Send them back
      // to the branch their session is scoped to (or to the picker when it is
      // not scoped yet) instead of leaving them on another branch's URL.
      setReady(true);
      setSyncing(false);
      navigate(tokenCode ? `/${tokenLocationCode}/dashboard` : '/select-branch', { replace: true });
      return;
    }

    // Admin fallback: resolve branchCode → branchId via locations list
    let cancelled = false;
    getAllLocations()
      .then((res: any) => {
        if (cancelled) return;
        const list: any[] =
          res?.data?.locations ??
          res?.data?.branches ??
          (Array.isArray(res?.data) ? res.data : []);
        const loc = list.find((l) => normalizeCode(l.locationCode) === urlCode);
        if (!loc?.id) {
          // Unknown code (e.g. a stale "/dashboard" link): BranchLayout keeps
          // its spinner while the URL and token disagree, so leave this URL.
          setReady(true);
          setSyncing(false);
          navigate(tokenCode ? `/${tokenLocationCode}/dashboard` : '/superadmin/dashboard', { replace: true });
          return;
        }
        return syncWithBranchId(loc.id);
      })
      .catch(() => {
        if (cancelled) return;
        setError('Could not switch to this page');
        setReady(true);
        setSyncing(false);
      });

    return () => {
      cancelled = true;
      // Allow the re-run to start a fresh lookup instead of bailing out on the
      // sync key and leaving the layout stuck on its spinner.
      syncKeyRef.current = null;
    };
  }, [branchCode, routeKey, tokenLocationCode, user, assignedBranches, isAdmin, dispatch, getAllLocations, navigate, applySessionUser]);

  const isAligned =
    !branchCode ||
    normalizeCode(branchCode) === normalizeCode(tokenLocationCode);

  return {
    branchCode,
    locationId: user?.locationId ?? null,
    locationCode: tokenLocationCode,
    ready: ready && isAligned,
    syncing,
    error,
    isAligned,
  };
}

export default useBranchScope;
