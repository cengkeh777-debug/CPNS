import { SubtestCategory } from '../utils/cpnsScoring';

export interface LearningModule {
  id: string;
  category: SubtestCategory;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  keyConcepts: string[];
  summary: string;
  sections: Array<{
    heading: string;
    body: string;
    example?: string;
  }>;
  examTips: string[];
}

export const CPNS_CURRICULUM: LearningModule[] = [
  // TWK
  {
    id: 'twk-pancasila',
    category: 'TWK',
    title: 'Pancasila sebagai Ideologi & Etika ASN',
    subtitle: 'Kedudukan Pancasila, Pancasila sebagai ideologi terbuka, dan implementasi butir sila.',
    estimatedMinutes: 15,
    keyConcepts: [
      'Sumber dari segala sumber hukum negara (UU No. 12 Tahun 2011)',
      'Dimensi Idealitas, Normativitas, dan Realitas sebagai Ideologi Terbuka',
      'Penerapan Sila 1–5 dalam studi kasus pelayanan publik & etika birokrasi',
    ],
    summary:
      'Soal TWK Pancasila pada SKD BKN modern menitikberatkan pada analisis kasus nyata: membedakan pengamalan Sila ke-2 (kemanusiaan/kesetaraan hak) dengan Sila ke-5 (keadilan sosial/hak umum), serta Sila ke-3 (persatuan) dengan Bela Negara.',
    sections: [
      {
        heading: '1. Membedakan Sila ke-2 dan Sila ke-5 dalam Kasus Soal',
        body: 'Sila ke-2 (Kemanusiaan yang Adil dan Beradab) berfokus pada penghormatan martabat individu, empati kemanusiaan, anti-diskriminasi, dan kesamaan derajat. Sebaliknya, Sila ke-5 (Keadilan Sosial bagi Seluruh Rakyat Indonesia) berfokus pada pemerataan kesejahteraan publik, keseimbangan hak dan kewajiban di ruang publik, serta menghindari gaya hidup boros atau penyalahgunaan fasilitas umum.',
        example:
          'Contoh: ASN mendahulukan lansia atau penyandang disabilitas di loket layanan merupakan wujud Sila ke-2, sedangkan mengelola anggaran negara secara transparan agar manfaatnya merata ke desa tertinggal merupakan wujud Sila ke-5.',
      },
      {
        heading: '2. Pancasila sebagai Ideologi Terbuka',
        body: 'Nilai dasar Pancasila (Ketuhanan, Kemanusiaan, Persatuan, Kerakyatan, Keadilan) bersifat tetap, sedangkan nilai instrumental (UUD, UU, PP) dan nilai praksis (perilaku sehari-hari) berkembang dinamis mengikuti zaman tanpa mengubah jati diri bangsa.',
      },
    ],
    examTips: [
      'Jika soal menyinggung musyawarah atau menghormati hasil rapat meski berbeda pendapat, pilih Sila ke-4.',
      'Jika soal menyinggung menjaga fasilitas umum, hemat energi, atau kerja bakti merata, condong ke Sila ke-5.',
    ],
  },
  {
    id: 'twk-uud1945',
    category: 'TWK',
    title: 'UUD NRI Tahun 1945 & Tata Lembaga Negara',
    subtitle: 'Pasal-pasal kunci, Amandemen I–IV, serta kewenangan MPR, DPR, MK, MA, dan BPK.',
    estimatedMinutes: 18,
    keyConcepts: [
      'Pasal 1 ayat (1)–(3): Negara kesatuan berbentuk republik, kedaulatan rakyat, negara hukum',
      'Pasal 27–34: Hak & kewajiban warga negara, HAM, pertahanan, pendidikan, dan perekonomian',
      'Hubungan check and balances antarlembaga pasca-amandemen',
    ],
    summary:
      'Penguasaan pasal UUD 1945 tidak menuntut hafalan nomor ayat semata, melainkan pemahaman logika konstitusional: siapa berwenang menguji UU terhadap UUD (MK) vs peraturan di bawah UU terhadap UU (MA).',
    sections: [
      {
        heading: '1. Pembagian Kewenangan Yudikatif (MA, MK, KY)',
        body: 'Mahkamah Agung (MA) berwenang mengadili tingkat kasasi dan menguji peraturan perundang-undangan di bawah undang-undang (PP, Perpres, Perda) terhadap undang-undang. Mahkamah Konstitusi (MK) berwenang menguji undang-undang terhadap UUD 1945, memutus sengketa kewenangan lembaga negara, pembubaran parpol, dan perselisihan hasil pemilu.',
        example:
          'Komisi Yudisial (KY) bersifat mandiri dan berwenang mengusulkan pengangkatan hakim agung serta menjaga kehormatan/perilaku hakim.',
      },
      {
        heading: '2. Hak & Kewajiban Konstitusional (Pasal 27–34)',
        body: 'Pasal 27 ayat (3) mengatur hak dan kewajiban ikut serta dalam upaya pembelaan negara, sedangkan Pasal 30 ayat (1) mengatur pertahanan dan keamanan negara. Pasal 31 mewajibkan anggaran pendidikan minimal 20% dari APBN dan APBD.',
      },
    ],
    examTips: [
      'Bedakan Bela Negara (Pasal 27 ayat 3) dengan Pertahanan & Keamanan (Pasal 30 ayat 1).',
      'Ingat: Amandemen UUD 1945 dilakukan sebanyak 4 kali (1999, 2000, 2001, 2002) tanpa mengubah Pembukaan UUD 1945.',
    ],
  },
  {
    id: 'twk-nkri-bhinneka',
    category: 'TWK',
    title: 'NKRI, Wawasan Nusantara & Bhinneka Tunggal Ika',
    subtitle: 'Bentuk negara kesatuan, otonomi daerah, dan pengelolaan keberagaman sosial budaya.',
    estimatedMinutes: 14,
    keyConcepts: [
      'Pasal 18 UUD 1945: Desentralisasi dan otonomi seluas-luasnya',
      '6 Urusan Pemerintahan Absolut (Polugri, Pertahanan, Keamanan, Yustisi, Moneter/Fiskal, Agama)',
      'Prinsip Bhinneka Tunggal Ika: inklusif, tidak sektarian, dan konvergen',
    ],
    summary:
      'NKRI menganut asas desentralisasi dengan tetap mempertahankan 6 urusan pemerintahan absolut di pemerintah pusat. Prinsip Bhinneka Tunggal Ika menuntut ASN melayani seluruh lapisan masyarakat tanpa diskriminasi suku, agama, atau daerah.',
    sections: [
      {
        heading: '1. Enam Urusan Pemerintahan Absolut Pemerintah Pusat',
        body: 'Berdasarkan UU No. 23 Tahun 2014 tentang Pemerintahan Daerah, urusan absolut yang sepenuhnya menjadi kewenangan pusat meliputi: Politik Luar Negeri, Pertahanan, Keamanan, Yustisi, Moneter dan Fiskal Nasional, serta Agama.',
        example:
          'Kesehatan, pendidikan, dan pekerjaan umum merupakan urusan pemerintahan konkuren yang dibagi antara Pusat, Provinsi, dan Kabupaten/Kota.',
      },
      {
        heading: '2. Wawasan Nusantara & Ketahanan Nasional',
        body: 'Wawasan Nusantara memandang Indonesia sebagai satu kesatuan politik, ekonomi, sosial budaya, dan pertahanan keamanan. Deklarasi Djuanda (13 Desember 1957) menegaskan laut di antara pulau-pulau Indonesia merupakan penghubung, bukan pemisah.',
      },
    ],
    examTips: [
      'Ingat jembatan keledai 6 urusan absolut: Po-Per-Ke-Yu-Mo-A (Polugri, Pertahanan, Keamanan, Yustisi, Moneter, Agama).',
    ],
  },
  {
    id: 'twk-integritas-bela',
    category: 'TWK',
    title: 'Nasionalisme, Integritas, Anti-Korupsi & Bela Negara',
    subtitle: '9 nilai integritas KPK, tindak pidana korupsi, dan peran strategis ASN dalam bela negara.',
    estimatedMinutes: 15,
    keyConcepts: [
      '9 Nilai Integritas: Jujur, Peduli, Mandiri, Disiplin, Tanggung Jawab, Kerja Keras, Sederhana, Berani, Adil',
      'Perbedaan Gratifikasi, Suap, dan Pemerasan',
      'Bela Negara non-fisik sesuai profesi ASN',
    ],
    summary:
      'TWK Integritas menguji konsistensi moral calon ASN saat menghadapi dilema konflik kepentingan (conflict of interest), gratifikasi, dan tekanan atasan yang melanggar hukum.',
    sections: [
      {
        heading: '1. Membedakan Suap, Gratifikasi, dan Pemerasan',
        body: 'Suap terjadi ketika ada kesepakatan transaksional antara pemberi dan penerima untuk memengaruhi keputusan jabatan. Gratifikasi adalah pemberian dalam arti luas (hadiah, fasilitas, komisi) kepada pegawai negeri/penyelenggara negara yang berhubungan dengan jabatannya; wajib dilaporkan ke KPK maksimal 30 hari kerja agar tidak dianggap suap. Pemerasan terjadi ketika pejabat memaksa pihak lain memberi sesuatu dengan menyalahgunakan kekuasaan.',
      },
      {
        heading: '2. Lima Nilai Dasar Bela Negara',
        body: 'Cinta Tanah Air, Sadar Berbangsa dan Bernegara, Setia pada Pancasila sebagai Ideologi Negara, Rela Berkorban untuk Bangsa dan Negara, serta Kemampuan Awal Bela Negara (jasmani maupun rohani/profesionalisme kerja).',
      },
    ],
    examTips: [
      'Dalam soal dilema integritas, pilih tindakan yang tegas menolak pemberian, melaporkan sesuai prosedur, dan tetap melayani sesuai aturan.',
    ],
  },
  {
    id: 'twk-bahasa',
    category: 'TWK',
    title: 'Bahasa Indonesia Baku, Kalimat Efektif & Penalaran Teks',
    subtitle: 'Penerapan EYD V, identifikasi kalimat efektif, kata baku KBBI, dan ide pokok paragraf.',
    estimatedMinutes: 14,
    keyConcepts: [
      'Syarat Kalimat Efektif: kesepadanan subjek-predikat, kehematan, kesejajaran, kecermatan',
      'Kesalahan umum: preposisi di depan subjek, pleonasme (para hadirin sekalian)',
      'Menentukan kalimat utama (deduktif/induktif) dan simpulan teks',
    ],
    summary:
      'Soal Bahasa Indonesia pada TWK umumnya berjumlah 4–6 butir soal dan menjadi lumbung poin jika peserta teliti mengidentifikasi struktur Subjek-Predikat dan kehematan kata.',
    sections: [
      {
        heading: '1. Ciri Kalimat Tidak Efektif yang Paling Sering Keluar',
        body: 'Pertama, subjek didahului kata depan ("Bagi semua peserta harap berkumpul" -> salah karena "Bagi..." menjadi keterangan sehingga subjek hilang). Kedua, pemborosan kata/pleonasme ("sangat baik sekali", "agar supaya", "para tamu-tamu"). Ketiga, ketidaksejajaran imbuhan dalam perincian ("kegiatan meliputi penanaman, merawat, dan pemupukan" -> seharusnya "penanaman, perawatan, dan pemupukan").',
      },
    ],
    examTips: [
      'Cek apakah ada kata depan (di, bagi, untuk, dalam, kepada) sebelum kata benda di awal kalimat tanpa tanda koma atau tanpa subjek pengganti.',
    ],
  },

  // TIU
  {
    id: 'tiu-verbal',
    category: 'TIU',
    title: 'Kemampuan Verbal: Analogi, Silogisme & Penalaran Analitis',
    subtitle: 'Penarikan kesimpulan logis (kuantor semua/sebagian) dan pemetaan urutan posisi.',
    estimatedMinutes: 16,
    keyConcepts: [
      'Analogi: samakan hubungan sebab-akibat, fungsi, bagian-keseluruhan, dan urutan',
      'Silogisme: p -> q, ~q => ~p (Modus Tollens) dan negasi pernyataan majemuk',
      'Penalaran Analitis: membuat bagan garis urutan atau tabel syarat cepat',
    ],
    summary:
      'Kunci kecepatan di TIU Verbal adalah tidak mengandalkan intuisi bahasa sehari-hari untuk silogisme, melainkan memakai hukum logika formal.',
    sections: [
      {
        heading: '1. Rumus Wajib Silogisme & Negasi',
        body: 'Jika Premis 1: "Semua A adalah B" dan Premis 2: "Sebagian A adalah C", maka simpulan sah adalah "Sebagian B adalah C" atau "Sebagian C adalah B". Ingat: jika salah satu premis partikular ("sebagian/ada/beberapa"), maka simpulan TIDAK BOLEH universal ("semua").',
        example:
          'Negasi dari "Jika hujan turun maka jalanan licin" (p -> q) adalah "Hujan turun DAN jalanan tidak licin" (p ∧ ~q), bukan "Jika tidak hujan...".',
      },
      {
        heading: '2. Strategi Penalaran Analitis (Urutan & Jadwal)',
        body: 'Tulis inisial huruf subjek dan gambar tanda ketidaksamaan (< / >) atau slot kotak. Kerjakan syarat yang paling pasti terlebih dahulu sebelum syarat kondisional ("jika... maka...").',
      },
    ],
    examTips: [
      'Untuk Analogi, buat kalimat penghubung spesifik dengan urutan arah yang sama persis antara pasangan kiri dan kanan.',
    ],
  },
  {
    id: 'tiu-deret',
    category: 'TIU',
    title: 'Deret Angka & Pola Bilangan',
    subtitle: 'Mengenali pola satu larik, dua larik, tiga larik, Fibonacci, dan selisih bertingkat.',
    estimatedMinutes: 15,
    keyConcepts: [
      'Cek pola selisih berdekatan (+, -, x, ÷) terlebih dahulu',
      'Jika naik-turun tidak beraturan, periksa pola lompat 1 (dua larik) atau lompat 2 (tiga larik)',
      'Waspadai pola bilangan prima, kuadrat (n²), dan kubik (n³)',
    ],
    summary:
      'Deret angka TIU BKN dapat diselesaikan rata-rata dalam 25–35 detik jika peserta mengenali kapan harus beralih dari pola satu larik ke pola dua/tiga larik.',
    sections: [
      {
        heading: '1. Algoritma 3 Langkah Membaca Deret',
        body: 'Langkah 1: Hitung selisih antar suku berurutan. Jika konstan atau membentuk deret aritmetika bertingkat, pola langsung terlihat. Langkah 2: Jika deret melonjak besar lalu kecil (fluktuatif), uji lompatan dua larik (suku ke-1, 3, 5... dan suku ke-2, 4, 6...). Langkah 3: Uji penjumlahan dua suku sebelumnya (Fibonacci) atau perkalian dengan penambah tetap (×2 + 1).',
        example: 'Contoh: 3, 7, 15, 31, 63, ... -> Pola ×2 + 1, maka suku berikutnya adalah 63×2 + 1 = 127.',
      },
    ],
    examTips: [
      'Hafalkan bilangan kuadrat 1² s.d. 25² dan pangkat tiga 1³ s.d. 10³ untuk mempercepat deteksi pola selisih.',
    ],
  },
  {
    id: 'tiu-kuantitatif',
    category: 'TIU',
    title: 'Berhitung Cepat, Perbandingan Kuantitatif & Soal Cerita',
    subtitle: 'Pecahan istimewa, perbandingan senilai vs berbalik nilai, serta hubungan P dan Q.',
    estimatedMinutes: 18,
    keyConcepts: [
      'Konversi pecahan-persen istimewa (1/8 = 12,5%, 1/6 = 16,67%, 1/3 = 33,33%, 3/8 = 37,5%)',
      'Perbandingan berbalik nilai (pekerja vs hari, kecepatan vs waktu): A1 × B1 = A2 × B2',
      'Soal P vs Q: evaluasi apakah P > Q, P < Q, P = Q, atau informasi tidak cukup',
    ],
    summary:
      'Pada soal perbandingan kuantitatif (P dan Q) dan hitung cepat, hindari menghitung angka besar secara manual jika bisa disederhanakan melalui faktorisasi aljabar atau estimasi pecahan istimewa.',
    sections: [
      {
        heading: '1. Trik Aljabar & Pecahan Istimewa',
        body: 'Gunakan identitas selisih kuadrat a² - b² = (a + b)(a - b). Untuk persentase seperti 37,5% × 480, langsung ubah 37,5% menjadi 3/8 sehingga 3/8 × 480 = 180 dalam 3 detik.',
      },
      {
        heading: '2. Perbandingan Senilai vs Berbalik Nilai',
        body: 'Jika satu variabel naik menyebabkan variabel lain naik (misalnya jarak dan bensin), gunakan perkalian silang (senilai). Jika satu naik menyebabkan yang lain turun (jumlah pekerja dan lama selesai, atau kecepatan dan waktu tempuh), gunakan perkalian sejajar (berbalik nilai).',
      },
    ],
    examTips: [
      'Pada soal P dan Q dengan variabel tanpa syarat positif/negatif (misal x² = 16), ingat bahwa x bisa +4 atau -4 sehingga informasi mungkin tidak cukup untuk menentukan hubungan!',
    ],
  },
  {
    id: 'tiu-figural',
    category: 'TIU',
    title: 'Kemampuan Figural: Analogi, Ketidaksamaan & Serial Gambar',
    subtitle: 'Analisis rotasi searah/berlawanan jarum jam, pencerminan, dan perubahan jumlah sisi.',
    estimatedMinutes: 12,
    keyConcepts: [
      'Fokus pada 1 elemen spesifik terlebih dahulu (misal titik hitam atau arah panah)',
      'Lacak sudut rotasi (45°, 90°, 135°, 180°) searah atau berlawanan jarum jam',
      'Hitung jumlah sisi, titik potong, atau warna hitam-putih bergantian',
    ],
    summary:
      'Soal figural sering menjebak karena peserta mencoba melihat gambar secara keseluruhan sekaligus. Metode terbaik adalah mengeliminasi opsi berdasarkan pergerakan satu komponen paling mencolok.',
    sections: [
      {
        heading: '1. Teknik Eliminasi Satu Komponen',
        body: 'Pada soal serial 4 kotak, pilih elemen paling kecil (misal lingkaran kecil di sudut). Catat posisinya: kiri-atas -> kanan-atas -> kanan-bawah -> berarti langkah ke-4 pasti kiri-bawah. Langsung coret opsi yang posisi lingkarannya salah.',
      },
    ],
    examTips: [
      'Jangan terkecoh ukuran besar bangun; selalu cek konsistensi jumlah sudut/sisi dan arah rotasi.',
    ],
  },

  // TKP
  {
    id: 'tkp-pelayanan',
    category: 'TKP',
    title: 'Pelayanan Publik & Orientasi Kepuasan Masyarakat',
    subtitle: 'Menentukan opsi skor 5 dalam situasi keluhan warga, antrean, dan keterbatasan layanan.',
    estimatedMinutes: 14,
    keyConcepts: [
      'Ramah, sigap, empatik, dan tetap patuh pada prosedur/SOP resmi',
      'Memberikan solusi konkret langsung tanpa melempar tanggung jawab',
      'Adil dan tidak membeda-bedakan latar belakang pemohon layanan',
    ],
    summary:
      'Dalam TKP tidak ada jawaban bernilai nol jika dijawab. Untuk meraih nilai maksimal 5, pilih opsi yang menunjukkan aksi nyata membantu pemohon sesuai ketentuan tanpa melanggar SOP maupun menunda pelayanan.',
    sections: [
      {
        heading: '1. Pola Opsi Skor 5 Pelayanan Publik',
        body: 'Opsi bernilai 5 selalu menggabungkan dua hal: (1) sikap melayani dengan tenang/empatik, dan (2) tindakan solusi yang sesuai aturan. Hindari opsi yang menolak mentah-mentah tanpa arahan atau justru melanggar aturan demi menyenangkan satu pihak.',
      },
    ],
    examTips: [
      'Jika ada dua opsi sama-sama baik, pilih yang mengambil tindakan paling proaktif dan tetap sesuai prosedur instansi.',
    ],
  },
  {
    id: 'tkp-jejaring',
    category: 'TWK' === ('TWK' as string) ? 'TKP' : 'TKP',
    title: 'Jejaring Kerja & Sosial Budaya',
    subtitle: 'Kolaborasi lintas tim, menyelesaikan konflik rekan kerja, dan adaptasi keberagaman.',
    estimatedMinutes: 14,
    keyConcepts: [
      'Mengedepankan komunikasi terbuka, saling menghargai, dan tujuan bersama instansi',
      'Beradaptasi cepat dengan budaya lokal saat ditempatkan di daerah baru',
      'Menjadi penengah yang objektif saat terjadi perbedaan pendapat tim',
    ],
    summary:
      'Penempatan ASN dapat berada di seluruh wilayah Indonesia. Soal Sosial Budaya dan Jejaring Kerja menguji kematangan emosi, toleransi aktif, dan kemampuan membangun sinergi kerja.',
    sections: [
      {
        heading: '1. Menghadapi Konflik Tim atau Perbedaan Budaya',
        body: 'Skor tertinggi (5) diberikan kepada sikap yang menghormati norma setempat tanpa kehilangan profesionalisme, serta mengajak pihak berkonflik berdialog mencari titik temu demi kelancaran tugas publik.',
      },
    ],
    examTips: [
      'Hindari opsi yang bersikap pasif ("diam saja agar tidak ikut campur") atau memihak secara emosional.',
    ],
  },
  {
    id: 'tkp-tik-profesional',
    category: 'TKP',
    title: 'Profesionalisme & Teknologi Informasi Komunikasi (TIK)',
    subtitle: 'Adaptasi sistem digital pemerintahan (SPBE), efisiensi kerja, dan disiplin tenggat.',
    estimatedMinutes: 14,
    keyConcepts: [
      'Antusias mempelajari sistem TI baru dan membantu rekan yang belum terbiasa',
      'Menjaga keamanan data instansi dan etika bermedia sosial sebagai ASN',
      'Menyelesaikan tugas prioritas tepat waktu meskipun menghadapi kendala teknis',
    ],
    summary:
      'Transformasi digital birokrasi menuntut ASN adaptif terhadap aplikasi kerja baru sekaligus menjaga kerahasiaan data negara dan integritas jam kerja.',
    sections: [
      {
        heading: '1. Sikap Terbaik Menghadapi Sistem Digital Baru',
        body: 'Opsi bernilai 5 menunjukkan kemauan belajar mandiri atau mengikuti pelatihan segera, memanfaatkan fitur digital untuk mempercepat layanan, serta berbagi panduan kepada rekan satu unit.',
      },
    ],
    examTips: [
      'Pilih opsi yang memadukan inisiatif belajar teknologi dan tanggung jawab penyelesaian pekerjaan utama.',
    ],
  },
  {
    id: 'tkp-antiradikalisme',
    category: 'TKP',
    title: 'Anti-Radikalisme & Wawasan Moderasi Bernegara',
    subtitle: 'Merespons ujaran intoleransi, penyebaran hoaks, dan penolakan ideologi Pancasila.',
    estimatedMinutes: 14,
    keyConcepts: [
      'Deteksi dini potensi intoleransi, ekstremisme, dan ujaran kebencian di lingkungan kerja',
      'Mengutamakan klarifikasi berbasis fakta, dialog persuasif, dan pelaporan berjenjang sesuai aturan',
      'Menjaga netralitas ASN serta kesetiaan penuh terhadap Pancasila dan UUD 1945',
    ],
    summary:
      'Materi Anti-Radikalisme adalah bagian penting dari TKP sejak seleksi CASN terkini. Peserta diuji ketegasannya dalam menolak paham anti-NKRI namun tetap menempuh langkah bijak, terukur, dan taat hukum.',
    sections: [
      {
        heading: '1. Respons Tepat terhadap Konten/Ajakan Radikal di Kantor',
        body: 'Skor 5 diberikan pada respons yang tidak ikut menyebarkan, menolak secara tegas namun santun dengan argumen konstitusional, mengingatkan rekan kerja, dan melaporkan kepada atasan/pejabat berwenang bila terindikasi pelanggaran disiplin ASN yang serius.',
      },
    ],
    examTips: [
      'Jangan memilih opsi yang apatis ("mengabaikan karena urusan pribadi") atau main hakim sendiri dengan kekerasan.',
    ],
  },
];
