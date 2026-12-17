import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import Layout from '../components/Layout';
import Icon from '../components/Icon';
import PageLoader from '../components/PageLoader';
import { useAuth } from '../context/AuthContext';
import { useQna } from '../lib/qna';
import { suggestedQuestions } from '../lib/studyBot';

const formatDate = (iso) =>
  new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Halaman Tanya Jawab peserta (poin 7): pertanyaan dijawab otomatis oleh bot. */
export default function QnA() {
  const { user, loading, displayName } = useAuth();
  const { entries, ask, remove, clear } = useQna(user?.id);
  const [question, setQuestion] = useState('');
  const [error, setError] = useState('');

  if (loading) return (
    <Layout>
      <PageLoader label="Membuka tanya jawab…" />
    </Layout>
  );
  if (!user) return <Navigate to="/login" replace />;

  function submit(event) {
    event.preventDefault();
    const trimmed = question.trim();
    if (trimmed.length < 4) {
      setError('Tulis pertanyaan minimal 4 huruf, ya.');
      return;
    }
    setError('');
    ask(trimmed);
    setQuestion('');
  }

  return (
    <Layout>
      <section className="fade-in mx-auto max-w-3xl">
        <div className="rounded-[2rem] bg-white p-6 shadow-card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-extrabold tracking-wide text-purple">TANYA JAWAB</p>
              <h1 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">Ada yang ingin kamu tanyakan?</h1>
              <p className="mt-1 text-sm font-semibold text-muted">
                Halo {displayName}! Tulis pertanyaanmu, Bot Belajar akan menjawab dari materi aplikasi.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e9f9df] px-3 py-2 text-xs font-extrabold text-[#369000]">
              <Icon name="wifi_off" className="text-[16px]" /> Bisa tanpa internet
            </span>
          </div>

          <form onSubmit={submit} className="mt-5">
            <label htmlFor="qna-question" className="mb-2 block text-sm font-extrabold">Pertanyaanmu</label>
            <textarea
              id="qna-question"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              rows={3}
              maxLength={300}
              placeholder="Contoh: kenapa tumbuhan butuh cahaya matahari?"
              className="focus-ring w-full rounded-2xl border-2 border-purple-100 px-4 py-3 text-sm font-bold text-ink placeholder:text-[#aaa5b7]"
            />
            {error && (
              <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#b03b60]">
                <Icon name="error" className="text-[16px]" /> {error}
              </p>
            )}
            <button
              type="submit"
              className="btn-press mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-purple font-extrabold text-white shadow-[0_5px_0_#491cc5]"
            >
              <Icon name="send" className="text-[20px]" /> Kirim pertanyaan
            </button>
          </form>

          <div className="mt-4">
            <p className="text-xs font-extrabold text-muted">Coba tanyakan ini:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {suggestedQuestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setQuestion(item)}
                  className="rounded-full bg-lilac px-3 py-1.5 text-[11px] font-extrabold text-purple"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mb-3 mt-7 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold text-purple">RIWAYAT</p>
            <h2 className="mt-1 font-display text-xl font-bold">Pertanyaan &amp; jawaban</h2>
          </div>
          {entries.length > 0 && (
            <button type="button" onClick={clear} className="text-xs font-extrabold text-muted hover:text-[#b03b60]">
              Hapus semua
            </button>
          )}
        </div>

        {entries.length === 0 ? (
          <div className="rounded-[1.75rem] bg-white p-8 text-center shadow-card">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-lilac text-purple">
              <Icon name="forum" className="text-[28px]" />
            </span>
            <p className="mt-3 font-display text-lg font-bold">Belum ada pertanyaan</p>
            <p className="mt-1 text-sm font-semibold text-muted">Tulis pertanyaan pertamamu di kolom atas.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => (
              <article key={entry.id} className="rounded-[1.75rem] bg-white p-5 shadow-[0_8px_22px_rgba(95,59,218,.08)]">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-display text-base font-bold leading-6 text-ink">{entry.question}</p>
                  <button
                    type="button"
                    onClick={() => remove(entry.id)}
                    aria-label="Hapus pertanyaan"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted hover:bg-canvas"
                  >
                    <Icon name="delete" className="text-[18px]" />
                  </button>
                </div>
                <div className="mt-3 rounded-2xl bg-[#f8f5ff] p-4">
                  <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-purple">
                    <Icon name="smart_toy" className="text-[15px]" /> {entry.title || 'Bot Belajar'}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm font-semibold leading-6 text-muted">{entry.answer}</p>
                </div>
                <p className="mt-2 text-[11px] font-bold text-muted">{formatDate(entry.createdAt)}</p>
              </article>
            ))}
          </div>
        )}

        <p className="mt-5 text-center text-xs font-semibold text-muted">
          Jawaban bot bersifat ringkas. Untuk pertanyaan khusus, tanyakan langsung kepada guru pendamping.
        </p>
      </section>
    </Layout>
  );
}
