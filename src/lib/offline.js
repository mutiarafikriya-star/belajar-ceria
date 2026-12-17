// Akses offline: service worker hanya diaktifkan untuk akun Premium.
import { useEffect, useState } from 'react';

const STATUS_EVENT = 'belajar-ceria-offline-status';

export const isOfflineSupported = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

function notifyStatus() {
  window.dispatchEvent(new Event(STATUS_EVENT));
}

async function assetUrlsFromShell() {
  const urls = new Set(['/', '/index.html', '/manifest.webmanifest']);
  try {
    const response = await fetch('/index.html', { cache: 'no-store' });
    if (response.ok) {
      const html = await response.text();
      for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) urls.add(match[1]);
      for (const match of html.matchAll(/(?:src|href)="(\/src\/[^"]+)"/g)) urls.add(match[1]);
    }
  } catch (error) {
    /* saat offline, cukup pakai app shell yang sudah ada */
  }
  return [...urls];
}

/** Mendaftarkan service worker + menyimpan materi ke cache perangkat. */
export async function enableOfflineAccess() {
  if (!isOfflineSupported()) return { ok: false, reason: 'Browser ini belum mendukung mode offline.' };
  try {
    const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    await navigator.serviceWorker.ready;
    const urls = await assetUrlsFromShell();
    const target = registration.active || registration.waiting || navigator.serviceWorker.controller;
    target?.postMessage({ type: 'WARM_CACHE', urls });
    if (navigator.storage?.persist) {
      try {
        await navigator.storage.persist();
      } catch (error) {
        /* opsional */
      }
    }
    notifyStatus();
    return { ok: true };
  } catch (error) {
    return { ok: false, reason: error.message };
  }
}

/** Mematikan akses offline (dipakai saat akun bukan Premium). */
export async function disableOfflineAccess() {
  if (!isOfflineSupported()) return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations
        .filter((registration) => (registration.scope || '').startsWith(`${window.location.origin}/`))
        .map((registration) => registration.unregister()),
    );
    if (typeof caches !== 'undefined') {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key.startsWith('belajar-ceria')).map((key) => caches.delete(key)));
    }
  } catch (error) {
    console.warn('Mode offline tidak dapat dimatikan.', error);
  }
  notifyStatus();
}

async function readStatus() {
  if (!isOfflineSupported()) return { supported: false, active: false, cachedFiles: 0 };
  const registrations = await navigator.serviceWorker.getRegistrations().catch(() => []);
  const active = registrations.some((registration) => Boolean(registration.active));
  let cachedFiles = 0;
  if (typeof caches !== 'undefined') {
    const keys = await caches.keys();
    for (const key of keys.filter((name) => name.startsWith('belajar-ceria'))) {
      const cache = await caches.open(key);
      cachedFiles += (await cache.keys()).length;
    }
  }
  return { supported: true, active, cachedFiles };
}

/** Hook status offline: dukungan browser, service worker aktif, jumlah berkas, dan jaringan. */
export function useOfflineStatus() {
  const [status, setStatus] = useState({ supported: isOfflineSupported(), active: false, cachedFiles: 0 });
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));

  useEffect(() => {
    let mounted = true;
    const refresh = () => {
      readStatus().then((next) => {
        if (mounted) setStatus(next);
      });
    };
    refresh();
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener(STATUS_EVENT, refresh);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    if (isOfflineSupported()) navigator.serviceWorker.addEventListener('controllerchange', refresh);
    return () => {
      mounted = false;
      window.removeEventListener(STATUS_EVENT, refresh);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      if (isOfflineSupported()) navigator.serviceWorker.removeEventListener('controllerchange', refresh);
    };
  }, []);

  return { ...status, online };
}
