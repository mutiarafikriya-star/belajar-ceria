// Pengaturan belajar per akun (disimpan di localStorage).
// Dipakai untuk poin "waktu menjawab diatur klien" dan "kunci satu tab".
import { useCallback, useEffect, useState } from 'react';

const PREFIX = 'belajar-ceria-v2:settings';

export const ANSWER_TIME_OPTIONS = [
  { value: 0, label: 'Tanpa batas' },
  { value: 15, label: '15 detik' },
  { value: 30, label: '30 detik' },
  { value: 45, label: '45 detik' },
  { value: 60, label: '60 detik' },
  { value: 90, label: '90 detik' },
];

export const defaultSettings = {
  // 0 = tanpa batas waktu. Selain 0 = detik per soal.
  answerTimeSeconds: 60,
  // true = aplikasi hanya boleh terbuka di satu tab.
  singleTab: true,
};

const keyFor = (userId) => `${PREFIX}:${userId || 'tamu'}`;

export function loadSettings(userId) {
  try {
    const raw = JSON.parse(localStorage.getItem(keyFor(userId)) || '{}');
    const seconds = Number(raw.answerTimeSeconds);
    return {
      answerTimeSeconds: ANSWER_TIME_OPTIONS.some((option) => option.value === seconds) ? seconds : defaultSettings.answerTimeSeconds,
      singleTab: typeof raw.singleTab === 'boolean' ? raw.singleTab : defaultSettings.singleTab,
    };
  } catch (error) {
    console.warn('Pengaturan belajar tidak dapat dibaca.', error);
    return { ...defaultSettings };
  }
}

export function saveSettings(userId, settings) {
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent('belajar-ceria-settings', { detail: { userId } }));
  } catch (error) {
    console.error('Pengaturan belajar tidak dapat disimpan.', error);
  }
}

/** Hook pengaturan: otomatis memuat & menyimpan per akun. */
export function useSettings(userId) {
  const [settings, setSettings] = useState(() => loadSettings(userId));

  useEffect(() => {
    setSettings(loadSettings(userId));
    const onLocalChange = (event) => {
      if (!event.detail || event.detail.userId === userId) setSettings(loadSettings(userId));
    };
    window.addEventListener('belajar-ceria-settings', onLocalChange);
    window.addEventListener('storage', onLocalChange);
    return () => {
      window.removeEventListener('belajar-ceria-settings', onLocalChange);
      window.removeEventListener('storage', onLocalChange);
    };
  }, [userId]);

  const update = useCallback(
    (patch) => {
      const next = { ...loadSettings(userId), ...patch };
      saveSettings(userId, next);
      setSettings(next);
    },
    [userId],
  );

  return [settings, update];
}
