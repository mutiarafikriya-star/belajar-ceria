// Tanya jawab peserta: pertanyaan disimpan per akun di perangkat ini,
// lengkap dengan jawaban otomatis dari bot belajar.
import { useCallback, useEffect, useState } from 'react';
import { answerQuestion } from './studyBot';

const PREFIX = 'belajar-ceria-v2:qna';

const SEED = [
  {
    question: 'Bagaimana cara membuka semua materi?',
    source: 'bot',
  },
  {
    question: 'Apakah aplikasi bisa dipakai tanpa internet?',
    source: 'bot',
  },
  {
    question: 'Berapa batas waktu menjawab soal?',
    source: 'bot',
  },
];

const keyFor = (userId) => `${PREFIX}:${userId || 'tamu'}`;

function createEntry(question, answer, title) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    question,
    answer,
    title: title || 'Bot Belajar',
    createdAt: new Date().toISOString(),
  };
}

export function loadQna(userId) {
  try {
    const raw = localStorage.getItem(keyFor(userId));
    if (!raw) {
      const seeded = SEED.map((item) => {
        const result = answerQuestion(item.question);
        return createEntry(item.question, result.answer, result.title);
      });
      localStorage.setItem(keyFor(userId), JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item) => item && item.question) : [];
  } catch (error) {
    console.warn('Riwayat tanya jawab tidak dapat dibaca.', error);
    return [];
  }
}

function persist(userId, entries) {
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify(entries));
  } catch (error) {
    console.error('Riwayat tanya jawab tidak dapat disimpan.', error);
  }
}

export function useQna(userId) {
  const [entries, setEntries] = useState(() => loadQna(userId));

  useEffect(() => {
    setEntries(loadQna(userId));
  }, [userId]);

  const ask = useCallback(
    (question) => {
      const trimmed = String(question || '').trim();
      if (!trimmed) return null;
      const result = answerQuestion(trimmed);
      const entry = createEntry(trimmed, result.answer, result.title);
      setEntries((current) => {
        const next = [entry, ...current].slice(0, 50);
        persist(userId, next);
        return next;
      });
      return entry;
    },
    [userId],
  );

  const remove = useCallback(
    (id) => {
      setEntries((current) => {
        const next = current.filter((item) => item.id !== id);
        persist(userId, next);
        return next;
      });
    },
    [userId],
  );

  const clear = useCallback(() => {
    const next = [];
    persist(userId, next);
    setEntries(next);
  }, [userId]);

  return { entries, ask, remove, clear };
}
