import { useEffect, useRef, useState } from 'react';
import { answerQuestion, suggestedQuestions } from '../lib/studyBot';
import Icon from './Icon';

/**
 * Bot Belajar untuk peserta (poin 5).
 * Berjalan offline dari basis pengetahuan materi, jadi tetap bisa dipakai
 * pelanggan Premium walau tanpa internet.
 */
export default function StudyBot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'salam',
      role: 'bot',
      text: 'Hai! Aku Bot Belajar 🐘 Tanyakan materi pelajaran, cara belajar offline, atau aturan aplikasi. Aku menjawab tanpa internet, jadi tetap bisa dipakai di mana saja.',
    },
  ]);
  const listRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, open]);

  function send(text) {
    const question = String(text || input).trim();
    if (!question) return;
    const result = answerQuestion(question);
    setMessages((current) => [
      ...current,
      { id: `${Date.now()}-u`, role: 'user', text: question },
      { id: `${Date.now()}-b`, role: 'bot', text: result.answer, title: result.title },
    ]);
    setInput('');
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="btn-press fixed bottom-24 right-4 z-40 flex min-h-14 items-center gap-2 rounded-full bg-purple px-5 font-extrabold text-white shadow-[0_6px_0_#491cc5,0_12px_24px_rgba(95,59,218,.28)] md:bottom-6"
          aria-label="Buka Bot Belajar"
        >
          <Icon name="smart_toy" className="text-[24px]" />
          <span className="hidden sm:inline">Bot Belajar</span>
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="fade-in flex h-[86vh] w-full max-w-md flex-col overflow-hidden rounded-t-[2rem] bg-white shadow-2xl sm:h-[600px] sm:rounded-[2rem]">
            <div className="flex items-center justify-between gap-3 bg-purple px-5 py-4 text-white">
              <span className="flex items-center gap-2.5">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-white/20">
                  <Icon name="smart_toy" className="text-[24px]" />
                </span>
                <span>
                  <span className="block font-display text-base font-bold leading-tight">Bot Belajar</span>
                  <span className="text-[11px] font-bold text-white/80">Bisa dipakai tanpa internet</span>
                </span>
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup bot"
                className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/15"
              >
                <Icon name="close" className="text-[22px]" />
              </button>
            </div>

            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-[#faf8ff] px-4 py-4">
              {messages.map((message) => (
                <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm font-semibold leading-6 ${
                      message.role === 'user'
                        ? 'bg-purple text-white'
                        : 'bg-white text-ink shadow-[0_4px_14px_rgba(95,59,218,.08)]'
                    }`}
                  >
                    {message.role === 'bot' && message.title && (
                      <p className="mb-1 text-[11px] font-extrabold uppercase tracking-wide text-purple">{message.title}</p>
                    )}
                    {message.text}
                  </div>
                </div>
              ))}

              {messages.length <= 1 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {suggestedQuestions.slice(0, 4).map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => send(question)}
                      className="rounded-full bg-white px-3 py-2 text-[11px] font-extrabold text-purple shadow-sm ring-1 ring-purple-100"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                send();
              }}
              className="flex items-center gap-2 border-t border-purple-50 bg-white px-3 py-3"
            >
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Tulis pertanyaanmu…"
                aria-label="Pertanyaan untuk bot"
                className="focus-ring h-12 flex-1 rounded-full border-2 border-purple-100 px-4 text-sm font-bold text-ink placeholder:text-[#aaa5b7]"
              />
              <button
                type="submit"
                aria-label="Kirim pertanyaan"
                className="btn-press grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#c45100] text-white shadow-[0_4px_0_#873500]"
              >
                <Icon name="send" className="text-[21px]" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
