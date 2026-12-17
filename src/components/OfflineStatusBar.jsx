import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useOfflineStatus } from '../lib/offline';
import Icon from './Icon';

/**
 * Banner status akses offline.
 * Poin 1: aplikasi bisa dibuka tanpa internet hanya untuk akun yang sudah berbayar (Premium).
 */
export default function OfflineStatusBar() {
  const { isPremium } = useAuth();
  const { online, active, cachedFiles, supported } = useOfflineStatus();

  if (!online) {
    return (
      <div
        className={`mb-5 flex items-start gap-3 rounded-[1.5rem] border-2 p-4 ${
          isPremium ? 'border-[#c9ebff] bg-[#f0f9ff]' : 'border-[#ffe1b3] bg-[#fff8ec]'
        }`}
      >
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${isPremium ? 'bg-sky text-white' : 'bg-yellow text-[#654f00]'}`}>
          <Icon name={isPremium ? 'wifi_off' : 'lock'} className="text-[24px]" />
        </span>
        <div className="text-sm font-semibold leading-6 text-ink">
          <p className="font-display text-base font-bold">
            {isPremium ? 'Mode offline aktif' : 'Kamu sedang offline'}
          </p>
          <p className={isPremium ? 'text-[#0b6a9c]' : 'text-[#7a5f00]'}>
            {isPremium
              ? 'Materi dan latihan yang sudah tersimpan tetap bisa dibuka tanpa internet.'
              : 'Akses offline hanya untuk akun Premium. Materi yang sudah dibuka sebelumnya mungkin masih tampil, tetapi progres dan pembayaran butuh internet.'}
          </p>
          {!isPremium && (
            <Link to="/profil" className="mt-1 inline-block font-extrabold text-purple underline">
              Buka Premium untuk belajar offline
            </Link>
          )}
        </div>
      </div>
    );
  }

  if (!isPremium || !supported) return null;

  if (active && cachedFiles > 0) {
    return (
      <div className="mb-5 flex items-center gap-2.5 rounded-full bg-[#e9f9df] px-4 py-2.5 text-xs font-extrabold text-[#369000]">
        <Icon name="cloud_done" className="text-[18px]" /> Akses offline siap · {cachedFiles} berkas tersimpan
      </div>
    );
  }

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-full bg-[#eee5ff] px-4 py-2.5 text-xs font-extrabold text-purple">
      <span className="inline-flex items-center gap-2">
        <Icon name="download_for_offline" className="text-[18px]" /> Akses offline belum diunduh
      </span>
      <Link to="/profil" className="rounded-full bg-white px-3 py-1.5 text-[11px] font-extrabold text-purple shadow-sm">
        Atur di Profil
      </Link>
    </div>
  );
}
