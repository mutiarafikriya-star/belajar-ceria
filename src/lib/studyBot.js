// Bot belajar untuk peserta: menjawab pertanyaan materi & seputar aplikasi.
// Berjalan sepenuhnya offline (tanpa API / tanpa biaya) sehingga tetap bisa
// dipakai pelanggan Premium saat tidak ada internet.
import { subjects, PREMIUM_PRICE_LABEL } from '../data/subjects';

const normalize = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const STOPWORDS = new Set(['yang', 'apa', 'itu', 'adalah', 'dan', 'atau', 'di', 'ke', 'dari', 'untuk', 'aku', 'saya', 'kamu', 'bagaimana', 'gimana', 'cara', 'dong', 'ya', 'kah', 'tolong', 'jelaskan', 'maksudnya']);

/** Daftar pengetahuan bot: materi tiap topik + pertanyaan umum aplikasi. */
function buildKnowledge() {
  const entries = [];

  subjects.forEach((subject) => {
    entries.push({
      keywords: [normalize(subject.name), normalize(subject.short), 'mata pelajaran', 'pelajaran'],
      answer: `${subject.name} punya ${subject.topics.length} topik: ${subject.topics.map(([title], i) => `${i + 1}) ${title}`).join(', ')}. Buka menu Mata Pelajaran lalu pilih ${subject.short}.`,
      title: subject.short,
    });

    subject.topics.forEach(([title, description, remember], index) => {
      entries.push({
        keywords: [normalize(title), normalize(subject.name), `topik ${index + 1}`],
        answer: `${title}\n\n${description}\n\nPoin penting: ${remember}`,
        title: `${subject.short} · ${title}`,
      });
    });
  });

  entries.push(
    {
      keywords: ['premium', 'bayar', 'harga', 'langganan', 'qris', 'berbayar'],
      answer: `Premium sekali bayar ${PREMIUM_PRICE_LABEL} untuk satu akun dan berlaku selamanya. Setelah itu semua topik terbuka, ditambah akses offline (bisa dibuka tanpa internet), bot belajar, dan tanya jawab. Pembayaran lewat QRIS.`,
      title: 'Premium',
    },
    {
      keywords: ['offline', 'tanpa internet', 'sinyal', 'kuota'],
      answer: 'Akses offline hanya untuk akun Premium. Buka Profil, bagian "Akses offline", lalu tekan "Unduh untuk offline". Setelah itu aplikasi bisa dibuka walau tidak ada internet.',
      title: 'Akses offline',
    },
    {
      keywords: ['waktu', 'timer', 'batas waktu', 'durasi', 'detik', 'menjawab'],
      answer: 'Batas waktu menjawab diatur sendiri oleh klien/pengguna di halaman Profil, bagian "Waktu menjawab per soal" (tanpa batas, 15, 30, 45, 60, atau 90 detik). Timer berjalan di setiap soal latihan.',
      title: 'Waktu menjawab',
    },
    {
      keywords: ['tab', 'satu tab', 'kunci tab', 'dua tab'],
      answer: 'Aplikasi bisa dikunci hanya di satu tab supaya fokus belajar. Pengaturannya ada di Profil, bagian "Kunci satu tab". Saat aktif, membuka tab kedua akan menampilkan peringatan.',
      title: 'Kunci satu tab',
    },
    {
      keywords: ['bintang', 'poin', 'nilai', 'skor', 'pembahasan'],
      answer: 'Setiap latihan bernilai 0 sampai 100. Nilai 80 ke atas dapat 3 bintang, 60 ke atas dapat 2 bintang, selebihnya 1 bintang. Semua jawaban bisa dibaca ulang di pembahasan setelah latihan selesai.',
      title: 'Bintang & nilai',
    },
    {
      keywords: ['daftar', 'akun', 'masuk', 'login', 'sandi', 'password'],
      answer: 'Buat akun lewat tombol "Daftar gratis" (cukup nama panggilan, email, kata sandi, dan kelas). Kalau lupa kata sandi, hubungi admin sekolah atau guru agar akun diatur ulang.',
      title: 'Akun',
    },
    {
      keywords: ['tanya', 'pertanyaan', 'tanya jawab', 'bot', 'asisten'],
      answer: 'Kamu bisa bertanya di halaman Tanya Jawab atau langsung ke bot ini. Bot menjawab dari materi pelajaran yang tersedia, jadi jawabannya sesuai isi aplikasi.',
      title: 'Tanya jawab',
    },
    {
      keywords: ['suara', 'musik', 'backsound', 'audio'],
      answer: 'Suara (backsound dan efek bunyi) sudah dihilangkan dari aplikasi. Belajar jadi tanpa suara agar tidak mengganggu.',
      title: 'Suara',
    },
    {
      keywords: ['kelas', 'ganti kelas', 'tingkat'],
      answer: 'Kelas (1–3 SD) bisa diubah di halaman Profil. Progres belajar tetap tersimpan di akunmu.',
      title: 'Kelas',
    },
  );

  return entries.map((entry) => ({ ...entry, keywords: [...new Set(entry.keywords.map(normalize).filter(Boolean))] }));
}

export const knowledge = buildKnowledge();

export const suggestedQuestions = [
  'Apa itu Premium?',
  'Bagaimana cara belajar offline?',
  'Berapa lama waktu menjawab?',
  'Bagaimana cara dapat bintang?',
  'Apa itu gotong royong?',
  'Materi tentang hewan dan tumbuhan',
];

function scoreEntry(entry, query, tokens) {
  let total = 0;
  entry.keywords.forEach((keyword) => {
    if (!keyword) return;
    if (query.includes(keyword)) total += keyword.split(' ').length * 3;
    tokens.forEach((token) => {
      if (token.length < 3) return;
      if (keyword === token) total += 2;
      else if (keyword.includes(token) || token.includes(keyword)) total += 1;
    });
  });
  return total;
}

/**
 * Menjawab pertanyaan teks dengan mencocokkan kata kunci ke basis pengetahuan.
 * Mengembalikan { title, answer, matched }.
 */
export function answerQuestion(text) {
  const query = normalize(text);
  const tokens = query.split(' ').filter((token) => token && !STOPWORDS.has(token));

  if (!query) {
    return {
      title: 'Bot Belajar',
      answer: 'Tulis pertanyaanmu dulu, ya. Contoh: "Apa itu gotong royong?" atau "Bagaimana cara belajar offline?".',
      matched: false,
    };
  }

  let best = null;
  let bestScore = 0;
  knowledge.forEach((entry) => {
    const entryScore = scoreEntry(entry, query, tokens);
    if (entryScore > bestScore) {
      best = entry;
      bestScore = entryScore;
    }
  });

  if (best && bestScore >= 2) {
    return { title: best.title, answer: best.answer, matched: true };
  }

  // Bila hanya menyebut nama mata pelajaran, tampilkan daftar topiknya.
  const subject = subjects.find((item) => query.includes(normalize(item.name)) || query.includes(normalize(item.short)));
  if (subject) {
    return {
      title: subject.short,
      answer: `Aku punya ${subject.topics.length} topik ${subject.short}: ${subject.topics.map(([title], i) => `${i + 1}) ${title}`).join(', ')}. Sebutkan topiknya supaya aku jelaskan lebih detail.`,
      matched: true,
    };
  }

  return {
    title: 'Bot Belajar',
    answer:
      'Aku belum menemukan jawaban yang pas. Coba sebutkan mata pelajaran atau topiknya, misalnya "materi tentang hewan dan tumbuhan" atau "cara mendapat bintang". Kalau masih bingung, tulis pertanyaanmu di halaman Tanya Jawab agar bisa dibantu guru.',
    matched: false,
  };
}
