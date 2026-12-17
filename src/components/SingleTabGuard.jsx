import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../lib/settings';
import Icon from './Icon';

const CHANNEL_NAME = 'belajar-ceria-tabs';
const TAB_ID = Math.random().toString(36).slice(2);

/**
 * Penjaga "tidak bisa membuka tab lain":
 * - Blokir Ctrl/Cmd/Shift + klik, klik tengah, dan window.open untuk tautan.
 * - Deteksi tab kedua lewat BroadcastChannel; tab lama diberi peringatan.
 * Bisa dimatikan lewat Profil -> "Kunci satu tab".
 */
export default function SingleTabGuard() {
  const { user } = useAuth();
  const [settings] = useSettings(user?.id);
  const enabled = settings.singleTab;
  const [conflict, setConflict] = useState(null); // 'another' | 'kicked'
  const [toast, setToast] = useState('');
  const channelRef = useRef(null);
  const toastTimer = useRef(null);

  const showToast = (message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2600);
  };

  // 1. Kunci hanya satu tab.
  useEffect(() => {
    if (!enabled || typeof BroadcastChannel === 'undefined') return undefined;
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channelRef.current = channel;
    let handled = false;

    channel.onmessage = (event) => {
      const data = event.data || {};
      if (data.tabId === TAB_ID) return;
      if (data.type === 'ping') channel.postMessage({ type: 'pong', tabId: TAB_ID });
      if (data.type === 'pong') {
        handled = true;
        setConflict((current) => current || 'another');
      }
      if (data.type === 'claim') setConflict('kicked');
      if (data.type === 'release') {
        setConflict(null);
        channel.postMessage({ type: 'claim', tabId: TAB_ID });
      }
    };

    // Tanya dulu apakah sudah ada tab lain yang aktif.
    channel.postMessage({ type: 'ping', tabId: TAB_ID });
    const timer = setTimeout(() => {
      if (!handled) channel.postMessage({ type: 'claim', tabId: TAB_ID });
    }, 400);

    const release = () => channel.postMessage({ type: 'release', tabId: TAB_ID });
    window.addEventListener('beforeunload', release);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('beforeunload', release);
      channel.postMessage({ type: 'release', tabId: TAB_ID });
      channel.close();
      channelRef.current = null;
    };
  }, [enabled]);

  // 2. Blokir upaya membuka tab/jendela baru.
  useEffect(() => {
    if (!enabled) return undefined;

    const originalOpen = window.open;
    window.open = (...args) => {
      showToast('Membuka tab baru tidak diizinkan. Belajar cukup di satu tab, ya.');
      return null;
    };

    const onClick = (event) => {
      if (!(event.ctrlKey || event.metaKey || event.shiftKey)) return;
      if (!event.target?.closest?.('a')) return;
      event.preventDefault();
      event.stopPropagation();
      showToast('Membuka tab baru tidak diizinkan. Gunakan tab ini saja.');
    };

    const onAuxClick = (event) => {
      if (event.button !== 1) return;
      if (!event.target?.closest?.('a')) return;
      event.preventDefault();
      showToast('Klik tengah untuk tab baru dimatikan.');
    };

    document.addEventListener('click', onClick, true);
    document.addEventListener('auxclick', onAuxClick, true);

    return () => {
      window.open = originalOpen;
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('auxclick', onAuxClick, true);
    };
  }, [enabled]);

  function useThisTab() {
    channelRef.current?.postMessage({ type: 'claim', tabId: TAB_ID });
    setConflict(null);
  }

  if (!enabled) return null;

  return (
    <>
      {toast && (
        <div className="fade-in fixed left-1/2 top-4 z-[60] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 rounded-2xl bg-ink/95 px-4 py-3 text-center text-sm font-bold text-white shadow-xl">
          {toast}
        </div>
      )}

      {conflict && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="fade-in w-full max-w-md rounded-[2rem] bg-white p-6 text-center shadow-2xl sm:p-8">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-[#fff4c9] text-[#9b7600]">
              <Icon name="tab" className="text-[34px]" />
            </span>
            <h2 className="mt-4 font-display text-xl font-bold text-ink">
              {conflict === 'kicked' ? 'Sesi dipindahkan ke tab lain' : 'Aplikasi sudah terbuka di tab lain'}
            </h2>
            <p className="mt-2 text-sm font-semibold leading-6 text-muted">
              Belajar Ceria hanya boleh dibuka di satu tab agar progres belajarmu tidak tertukar.
              Tutup tab ini, atau lanjutkan belajar di tab ini.
            </p>
            <button
              type="button"
              onClick={useThisTab}
              className="btn-press mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-purple font-extrabold text-white shadow-[0_5px_0_#491cc5]"
            >
              <Icon name="check_circle" className="text-[21px]" /> Lanjutkan di tab ini
            </button>
            <button
              type="button"
              onClick={() => window.close()}
              className="mt-2 min-h-11 w-full rounded-full border-2 border-purple-100 font-extrabold text-purple"
            >
              Tutup tab ini
            </button>
          </div>
        </div>
      )}
    </>
  );
}
