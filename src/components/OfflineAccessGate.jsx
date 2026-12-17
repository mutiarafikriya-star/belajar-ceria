import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { disableOfflineAccess, enableOfflineAccess } from '../lib/offline';

/**
 * Poin 1: akses offline hanya untuk akun yang sudah berbayar (Premium).
 * Service worker dipasang saat premium aktif, dan dilepas saat akun bukan premium.
 */
export default function OfflineAccessGate() {
  const { isPremium, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (isPremium) enableOfflineAccess();
    else disableOfflineAccess();
  }, [isPremium, loading]);

  return null;
}
