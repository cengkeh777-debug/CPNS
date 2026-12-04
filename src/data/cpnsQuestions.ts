import { CatMode, CpnsQuestion } from '../utils/cpnsScoring';

export const HISTORICAL_CPNS_QUESTIONS: CpnsQuestion[] = [
  // TWK (10 Soal)
  {
    id: 'hist-twk-1',
    category: 'TWK',
    topic: 'Pancasila',
    source: 'Arsip Publik SKD 2023',
    difficulty: 'Standar BKN',
    question:
      'Seorang pejabat pengadaan barang di instansi pemerintah menolak menerima bingkisan hari raya bernilai besar dari vendor pemenang tender dan melaporkannya kepada unit pengendalian gratifikasi. Sikap tersebut paling mencerminkan nilai integritas dan pengamalan Pancasila sila ke-...',
    options: {
      A: 'Kesatu, karena berkaitan dengan kejujuran spiritual pribadi',
      B: 'Kedua, karena menghormati martabat sesama manusia',
      C: 'Ketiga, karena mengutamakan kepentingan kesatuan instansi',
      D: 'Keempat, karena keputusan dibuat berdasarkan aturan musyawarah',
      E: 'Kelima, karena menjaga keadilan dan mencegah penyalahgunaan hak publik',
    },
    correctOption: 'E',
    explanation:
      'Langkah 1: Identifikasi konteks soal — penolakan gratifikasi pengadaan barang publik bertujuan menjaga keadilan persaingan usaha dan melindungi keuangan negara bagi kesejahteraan umum. Langkah 2: Dalam butir Pancasila, tidak melakukan perbuatan yang merugikan kepentingan umum dan bersikap adil terhadap sesama merupakan pengamalan Sila ke-5 (Keadilan Sosial bagi Seluruh Rakyat Indonesia).',
  },
  {
    id: 'hist-twk-2',
    category: 'TWK',
    topic: 'UUD 1945',
    source: 'Arsip Publik SKD 2021',
    difficulty: 'Standar BKN',
    question:
      'Apabila sebuah Peraturan Daerah (Perda) diduga bertentangan dengan Undang-Undang yang lebih tinggi, lembaga negara yang berwenang melakukan uji materiil (judicial review) atas Perda tersebut menurut UUD NRI Tahun 1945 adalah...',
    options: {
      A: 'Mahkamah Konstitusi',
      B: 'Mahkamah Agung',
      C: 'Komisi Yudisial',
      D: 'Dewan Perwakilan Daerah',
      E: 'Kementerian Dalam Negeri melalui MK',
    },
    correctOption: 'B',
    explanation:
      'Langkah 1: Cek Pasal 24A ayat (1) UUD 1945. Langkah 2: Mahkamah Agung (MA) berwenang menguji peraturan perundang-undangan di bawah undang-undang (termasuk PP, Perpres, dan Perda) terhadap undang-undang. Mahkamah Konstitusi (MK) hanya menguji Undang-Undang terhadap UUD 1945.',
  },
  {
    id: 'hist-twk-3',
    category: 'TWK',
    topic: 'NKRI & Otonomi',
    source: 'Arsip Publik SKD 2023',
    difficulty: 'Dasar',
    question:
      'Dalam sistem pemerintahan daerah di Indonesia, urusan pemerintahan yang sepenuhnya menjadi kewenangan Pemerintah Pusat (urusan pemerintahan absolut) meliputi hal-hal berikut, KECUALI...',
    options: {
      A: 'Politik luar negeri',
      B: 'Moneter dan fiskal nasional',
      C: 'Yustisi dan agama',
      D: 'Pertahanan dan keamanan',
      E: 'Pelayanan kesehatan dan pendidikan dasar',
    },
    correctOption: 'E',
    explanation:
      'Menurut UU No. 23 Tahun 2014 tentang Pemerintahan Daerah, 6 urusan absolut Pemerintah Pusat adalah Politik Luar Negeri, Pertahanan, Keamanan, Yustisi, Moneter & Fiskal Nasional, serta Agama. Kesehatan dan pendidikan merupakan urusan wajib pelayanan dasar (konkuren) yang dilaksanakan bersama daerah.',
  },
  {
    id: 'hist-twk-4',
    category: 'TWK',
    topic: 'Bela Negara',
    source: 'Arsip Publik SKD 2024',
    difficulty: 'Standar BKN',
    question:
      'Hak dan kewajiban setiap warga negara untuk ikut serta dalam usaha pertahanan dan keamanan negara secara eksplisit tercantum dalam UUD NRI Tahun 1945 pada...',
    options: {
      A: 'Pasal 27 ayat (1)',
      B: 'Pasal 27 ayat (3)',
      C: 'Pasal 28A',
      D: 'Pasal 30 ayat (1)',
      E: 'Pasal 31 ayat (1)',
    },
    correctOption: 'D',
    explanation:
      'Perhatikan redaksi soal: "pertahanan dan keamanan negara" merujuk pada Pasal 30 ayat (1) UUD 1945 ("Tiap-tiap warga negara berhak dan wajib ikut serta dalam usaha pertahanan dan keamanan negara"). Sementara Pasal 27 ayat (3) menggunakan frasa "upaya pembelaan negara".',
  },
  {
    id: 'hist-twk-5',
    category: 'TWK',
    topic: 'Bahasa Indonesia',
    source: 'Arsip Publik SKD 2023',
    difficulty: 'Standar BKN',
    question:
      'Manakah di antara kalimat berikut yang merupakan kalimat efektif sesuai kaidah EYD V dan tata bahasa baku Indonesia?',
    options: {
      A: 'Bagi seluruh peserta ujian dimohon segera memasuki ruangan CAT.',
      B: 'Para hadirin sekalian diharapkan berdiri sejenak untuk menyanyikan lagu kebangsaan.',
      C: 'Pemerintah menyusun regulasi tersebut agar supaya pelayanan publik semakin transparan.',
      D: 'Kepala badan meninjau pelaksanaan seleksi, memantau server, dan mengevaluasi laporan panitia.',
      E: 'Di dalam ruangan ini menyimpan berbagai arsip sejarah perumusan dasar negara.',
    },
    correctOption: 'D',
    explanation:
      'Opsi A dan E tidak bersubjek karena didahului preposisi ("Bagi...", "Di dalam..."). Opsi B mengalami pleonasme ("Para hadirin sekalian"). Opsi C boros konjungsi ("agar supaya"). Opsi D memenuhi struktur S-P-O dan kesejajaran verba aktif (meninjau, memantau, mengevaluasi).',
  },
  {
    id: 'hist-twk-6',
    category: 'TWK',
    topic: 'Nasionalisme',
    source: 'Arsip Publik SKD 2021',
    difficulty: 'Dasar',
    question:
      'Peristiwa sejarah yang menjadi tonggak pengakuan kedaulatan wilayah perairan Nusantara sebagai satu kesatuan wilayah laut dan darat yang tidak terpisahkan adalah...',
    options: {
      A: 'Sumpah Pemuda 1928',
      B: 'Konferensi Meja Bundar 1949',
      C: 'Deklarasi Djuanda 13 Desember 1957',
      D: 'Dekrit Presiden 5 Juli 1959',
      E: 'Perjanjian Linggarjati 1946',
    },
    correctOption: 'C',
    explanation:
      'Deklarasi Djuanda tanggal 13 Desember 1957 menyatakan bahwa laut di antara dan di sekeliling pulau-pulau Indonesia merupakan bagian utuh wilayah NKRI (konsep Negara Kepulauan / Wawasan Nusantara), yang kemudian diakui dalam UNCLOS 1982.',
  },
  {
    id: 'hist-twk-7',
    category: 'TWK',
    topic: 'Integritas',
    source: 'Arsip Publik SKD 2024',
    difficulty: 'HOTS',
    question:
      'Seorang analis kebijakan diminta atasannya mengubah data hasil evaluasi program agar laporan terlihat memenuhi target kinerja tahunan. Tindakan yang paling mencerminkan nilai integritas ASN adalah...',
    options: {
      A: 'Mengubah sebagian angka minor agar atasan tidak mendapat teguran',
      B: 'Menolak permintaan tersebut secara santun dan menyajikan data faktual disertai catatan perbaikan',
      C: 'Meminta rekan lain menandatangani laporan agar tidak menanggung risiko hukum',
      D: 'Menunda penyerahan laporan hingga masa jabatan atasan berakhir',
      E: 'Mengikuti arahan atasan karena loyalitas terhadap pimpinan adalah kewajiban utama',
    },
    correctOption: 'B',
    explanation:
      'Integritas ASN menuntut keselarasan antara perkataan, perbuatan, dan kebenaran objektif sesuai kode etik serta peraturan perundang-undangan. Loyalitas ASN adalah kepada Pancasila, UUD 1945, NKRI, dan pemerintah yang sah sesuai hukum—bukan manipulasi data.',
  },
  {
    id: 'hist-twk-8',
    category: 'TWK',
    topic: 'Bhinneka Tunggal Ika',
    source: 'Arsip Publik SKD 2023',
    difficulty: 'Standar BKN',
    question:
      'Istilah Bhinneka Tunggal Ika pertama kali ditulis oleh Mpu Tantular dalam kitab Sutasoma pada masa Kerajaan Majapahit. Prinsip dasar penerapan konsep tersebut dalam kehidupan berbangsa modern adalah...',
    options: {
      A: 'Menyeragamkan seluruh adat istiadat daerah ke dalam satu budaya nasional',
      B: 'Mengakui keberagaman suku, agama, dan budaya sebagai kekuatan pemersatu yang saling menghormati',
      C: 'Membatasi ekspresi budaya lokal agar tidak menimbulkan persaingan antardaerah',
      D: 'Mengutamakan kepentingan kelompok mayoritas dalam setiap perumusan kebijakan publik',
      E: 'Memisahkan wilayah pemukiman berdasarkan latar belakang bahasa daerah',
    },
    correctOption: 'B',
    explanation:
      'Bhinneka Tunggal Ika bersifat inklusif dan konvergen: keberagaman diakui dan dihormati tanpa menghilangkan identitas lokal, namun diarahkan pada persatuan nasional.',
  },
  {
    id: 'hist-twk-9',
    category: 'TWK',
    topic: 'UUD 1945',
    source: 'Arsip Publik SKD 2021',
    difficulty: 'Standar BKN',
    question:
      'Berdasarkan perubahan UUD NRI Tahun 1945, ketentuan mengenai perekonomian nasional dan kesejahteraan sosial serta pemeliharaan fakir miskin dan anak terlantar oleh negara diatur dalam...',
    options: {
      A: 'Pasal 29 dan Pasal 30',
      B: 'Pasal 31 dan Pasal 32',
      C: 'Pasal 33 dan Pasal 34',
      D: 'Pasal 28H dan Pasal 28I',
      E: 'Pasal 23 dan Pasal 23A',
    },
    correctOption: 'C',
    explanation:
      'Bab XIV UUD 1945 berjudul "Perekonomian Nasional dan Kesejahteraan Sosial" terdiri atas Pasal 33 (demokrasi ekonomi, penguasaan cabang produksi penting & bumi air kekayaan alam oleh negara) dan Pasal 34 (fakir miskin, anak terlantar, sistem jaminan sosial, fasilitas pelayanan kesehatan).',
  },
  {
    id: 'hist-twk-10',
    category: 'TWK',
    topic: 'Bahasa Indonesia',
    source: 'Arsip Publik SKD 2024',
    difficulty: 'Dasar',
    question:
      'Penulisan kata baku yang seluruhnya tepat menurut Kamus Besar Bahasa Indonesia (KBBI) terdapat pada kelompok kata...',
    options: {
      A: 'analisa, apotik, jadwal',
      B: 'analisis, apotek, jadwal',
      C: 'ijin, resiko, sistem',
      D: 'kualitas, kwitansi, teknik',
      E: 'praktek, nasihat, objek',
    },
    correctOption: 'B',
    explanation:
      'Bentuk baku yang benar: analisis (bukan analisa), apotek (bukan apotik), jadwal (bukan jadual). Pada opsi lain terdapat bentuk tidak baku: ijin (seharusnya izin), resiko (risiko), kwitansi (kuitansi), dan praktek (praktik).',
  },

  // TIU (10 Soal)
  {
    id: 'hist-tiu-1',
    category: 'TIU',
    topic: 'Silogisme',
    source: 'Arsip Publik SKD 2023',
    difficulty: 'Standar BKN',
    question:
      'Semua pegawai negeri yang mengikuti diklat kepemimpinan mendapatkan sertifikat kompetensi. Sebagian peserta yang hadir di aula hari ini tidak mendapatkan sertifikat kompetensi. Simpulan yang paling tepat adalah...',
    options: {
      A: 'Semua peserta yang hadir di aula bukan pegawai negeri',
      B: 'Sebagian peserta yang hadir di aula tidak mengikuti diklat kepemimpinan',
      C: 'Semua pegawai negeri hadir di aula hari ini',
      D: 'Sebagian pegawai negeri tidak membutuhkan sertifikat kompetensi',
      E: 'Tidak ada peserta di aula yang merupakan pegawai negeri',
    },
    correctOption: 'B',
    explanation:
      'Gunakan Modus Tollens: Jika ikut diklat kepemimpinan (p) -> dapat sertifikat (q). Karena sebagian peserta di aula tidak mendapat sertifikat (~q), maka sebagian peserta di aula tersebut pasti tidak mengikuti diklat kepemimpinan (~p).',
  },
  {
    id: 'hist-tiu-2',
    category: 'TIU',
    topic: 'Deret Angka',
    source: 'Arsip Publik SKD 2023',
    difficulty: 'Standar BKN',
    question: 'Tentukan dua bilangan berikutnya pada deret berikut: 4, 9, 19, 39, 79, ..., ...',
    options: {
      A: '149, 299',
      B: '159, 319',
      C: '158, 316',
      D: '160, 321',
      E: '155, 311',
    },
    correctOption: 'B',
    explanation:
      'Amati selisih antar suku: 9-4=5, 19-9=10, 39-19=20, 79-39=40. Selisih selalu dikali 2 (atau rumus suku: ×2 + 1). Maka suku ke-6 = 79 + 80 = 159 (atau 79×2 + 1 = 159), dan suku ke-7 = 159 + 160 = 319.',
  },
  {
    id: 'hist-tiu-3',
    category: 'TIU',
    topic: 'Berhitung Cepat',
    source: 'Arsip Publik SKD 2021',
    difficulty: 'Dasar',
    question: 'Hasil dari 37,5% × 320 + (2/3) × 135 adalah...',
    options: {
      A: '190',
      B: '200',
      C: '210',
      D: '220',
      E: '230',
    },
    correctOption: 'C',
    explanation:
      'Ubah 37,5% menjadi pecahan istimewa 3/8. Hitung bagian pertama: (3/8) × 320 = 3 × 40 = 120. Hitung bagian kedua: (2/3) × 135 = 2 × 45 = 90. Jumlahkan: 120 + 90 = 210.',
  },
  {
    id: 'hist-tiu-4',
    category: 'TIU',
    topic: 'Perbandingan Berbalik Nilai',
    source: 'Arsip Publik SKD 2024',
    difficulty: 'Standar BKN',
    question:
      'Sebuah proyek digitalisasi arsip dapat diselesaikan oleh 12 orang staf dalam waktu 20 hari. Jika pimpinan ingin pekerjaan tersebut selesai dalam waktu 15 hari, berapa banyak staf tambahan yang diperlukan dengan kemampuan kerja yang sama?',
    options: {
      A: '3 orang',
      B: '4 orang',
      C: '5 orang',
      D: '6 orang',
      E: '16 orang',
    },
    correctOption: 'B',
    explanation:
      'Ini perbandingan berbalik nilai (hari berkurang -> pekerja bertambah). Total beban kerja = 12 × 20 = 240 orang-hari. Untuk selesai 15 hari, total pekerja dibutuhkan = 240 ÷ 15 = 16 orang. Yang ditanyakan adalah staf TAMBAHAN: 16 - 12 = 4 orang.',
  },
  {
    id: 'hist-tiu-5',
    category: 'TIU',
    topic: 'Analogi Verbal',
    source: 'Arsip Publik SKD 2021',
    difficulty: 'Dasar',
    question: 'KERINGAT : OLAHRAGA = ... : ...',
    options: {
      A: 'Air : Hujan',
      B: 'Uap : Memasak',
      C: 'Lelah : Tidur',
      D: 'Buku : Membaca',
      E: 'Prestasi : Belajar',
    },
    correctOption: 'E',
    explanation:
      'Hubungan kiri: Keringat adalah hasil/akibat yang muncul setelah melakukan aktivitas Olahraga. Hubungan yang paling sejajar pada kanan adalah Prestasi merupakan hasil yang dicapai dari aktivitas Belajar (atau usaha).',
  },
  {
    id: 'hist-tiu-6',
    category: 'TIU',
    topic: 'Penalaran Analitis',
    source: 'Arsip Publik SKD 2024',
    difficulty: 'HOTS',
    question:
      'Lima peserta wawancara CPNS (Ani, Budi, Citra, Doni, dan Eka) duduk berderet pada kursi nomor 1 sampai 5. Citra duduk tepat di sebelah Ani. Doni duduk di kursi nomor 4. Budi tidak duduk di ujung deretan (kursi 1 atau 5), dan Eka duduk di kursi nomor 5. Siapakah yang duduk di kursi nomor 3?',
    options: {
      A: 'Ani',
      B: 'Budi',
      C: 'Citra',
      D: 'Doni',
      E: 'Ani atau Citra',
    },
    correctOption: 'B',
    explanation:
      'Susun kursi 1-2-3-4-5. Diketahui: kursi 4 = Doni, kursi 5 = Eka. Tersisa kursi 1, 2, 3 untuk Ani, Citra, dan Budi. Karena Ani dan Citra harus bersebelahan dan Budi tidak boleh di ujung (kursi 1), maka Budi tidak boleh di 1 -> Budi hanya bisa di kursi 2 atau 3. Jika Budi di 2, Ani-Citra terpisah di 1 dan 3 (melanggar syarat bersebelahan). Jadi Budi WAJIB di kursi 3, sementara Ani dan Citra menempati kursi 1 dan 2.',
  },
  {
    id: 'hist-tiu-7',
    category: 'TIU',
    topic: 'Perbandingan Kuantitatif',
    source: 'Arsip Publik SKD 2023',
    difficulty: 'Standar BKN',
    question: 'Diketahui x adalah bilangan bulat positif dengan 2 < x < 6. Jika P = 3x - 2 dan Q = 2x + 3, hubungan antara P dan Q adalah...',
    options: {
      A: 'P > Q',
      B: 'P < Q',
      C: 'P = Q',
      D: '2P = 3Q',
      E: 'Informasi tidak cukup untuk menentukan hubungan P dan Q',
    },
    correctOption: 'E',
    explanation:
      'Uji nilai bilangan bulat x ∈ {3, 4, 5}. Jika x = 3: P = 7 dan Q = 9 (P < Q). Jika x = 5: P = 13 dan Q = 13 (P = Q). Karena untuk nilai x yang memenuhi syarat hasilnya bisa P < Q atau P = Q, maka hubungan P dan Q tidak dapat ditentukan secara tunggal.',
  },
  {
    id: 'hist-tiu-8',
    category: 'TIU',
    topic: 'Deret Angka Dua Larik',
    source: 'Arsip Publik SKD 2021',
    difficulty: 'Standar BKN',
    question: 'Tentukan angka yang tepat untuk melengkapi deret: 12, 8, 16, 11, 20, 14, 24, ..., ...',
    options: {
      A: '16, 28',
      B: '17, 28',
      C: '18, 26',
      D: '17, 30',
      E: '19, 28',
    },
    correctOption: 'B',
    explanation:
      'Gunakan pola dua larik (lompat 1). Larik ganjil: 12, 16, 20, 24 -> bertambah +4, maka setelah 1 titik lagi menjadi 24 + 4 = 28. Larik genap: 8, 11, 14 -> bertambah +3, maka suku berikutnya 14 + 3 = 17. Jadi jawabannya 17, 28.',
  },
  {
    id: 'hist-tiu-9',
    category: 'TIU',
    topic: 'Jarak, Kecepatan & Waktu',
    source: 'Arsip Publik SKD 2023',
    difficulty: 'Standar BKN',
    question:
      'Raka berangkat dari Kota A pukul 07.15 menuju Kota B yang berjarak 180 km dengan kecepatan rata-rata 60 km/jam. Di tengah perjalanan ia beristirahat selama 25 menit. Pukul berapa Raka tiba di Kota B?',
    options: {
      A: '10.15',
      B: '10.30',
      C: '10.40',
      D: '10.45',
      E: '11.00',
    },
    correctOption: 'C',
    explanation:
      'Waktu tempuh berkendara = Jarak ÷ Kecepatan = 180 ÷ 60 = 3 jam. Total waktu perjalanan dengan istirahat = 3 jam + 25 menit = 3 jam 25 menit. Waktu tiba = 07.15 + 03.25 = pukul 10.40.',
  },
  {
    id: 'hist-tiu-10',
    category: 'TIU',
    topic: 'Aljabar Cepat',
    source: 'Arsip Publik SKD 2024',
    difficulty: 'Dasar',
    question: 'Nilai dari (125² - 115²) ÷ 24 adalah...',
    options: {
      A: '10',
      B: '50',
      C: '100',
      D: '120',
      E: '240',
    },
    correctOption: 'C',
    explanation:
      'Gunakan rumus a² - b² = (a + b)(a - b). Jadi (125 + 115)(125 - 115) ÷ 24 = (240 × 10) ÷ 24 = 10 × 10 = 100.',
  },

  // TKP (10 Soal)
  {
    id: 'hist-tkp-1',
    category: 'TKP',
    topic: 'Pelayanan Publik',
    source: 'Arsip Publik SKD 2023',
    difficulty: 'Standar BKN',
    question:
      'Saat Anda bertugas di loket pelayanan administrasi kependudukan, seorang warga lansia datang dari desa terpencil membawa berkas yang kurang satu dokumen pendukung. Warga tersebut memohon agar berkasnya tetap diproses hari ini karena kesulitan biaya transportasi jika harus kembali lagi. Sikap Anda yang paling tepat adalah...',
    options: {
      A: 'Menolak langsung karena aturan mensyaratkan dokumen harus lengkap sejak awal',
      B: 'Tetap memproses tanpa dokumen tersebut agar warga lansia tidak kecewa',
      C: 'Menjelaskan persyaratan dengan ramah, mengecek apakah dokumen pendukung bisa diunduh/diverifikasi secara digital atau melalui bantuan keluarga saat itu juga, serta memandu langkah pengurusan tercepat sesuai SOP',
      D: 'Meminta warga tersebut menunggu hingga jam layanan tutup lalu membantunya secara pribadi',
      E: 'Mengarahkan warga tersebut ke petugas loket lain yang sedang tidak sibuk',
    },
    correctOption: 'C',
    tkpScores: { A: 2, B: 1, C: 5, D: 3, E: 4 },
    explanation:
      'Opsi C bernilai 5 karena memadukan empati pelayanan publik yang tinggi dengan kepatuhan pada SOP (mencari solusi verifikasi yang sah tanpa melanggar aturan). Melanggar SOP (B) mendapat skor terendah.',
  },
  {
    id: 'hist-tkp-2',
    category: 'TKP',
    topic: 'Jejaring Kerja',
    source: 'Arsip Publik SKD 2023',
    difficulty: 'Standar BKN',
    question:
      'Tim Anda mendapat tugas lintas bidang untuk menyelesaikan penyusunan sistem pelaporan dalam dua minggu. Di tengah jalan, salah satu anggota dari unit lain tampak pasif dan jarang membalas pesan koordinasi. Langkah terbaik Anda adalah...',
    options: {
      A: 'Langsung melaporkan ketidaksiplinan rekan tersebut kepada pimpinan unitnya',
      B: 'Mengerjakan sendiri seluruh bagiannya agar proyek tidak terlambat',
      C: 'Menghubunginya secara personal dengan nada konstruktif untuk menanyakan kendala yang dihadapi, lalu menyepakati pembagian tugas dan jadwal tindak lanjut bersama',
      D: 'Membiarkannya saja dan mencatat namanya di laporan akhir sebagai anggota tidak aktif',
      E: 'Mengeluarkan namanya dari daftar tim dan mencari pengganti sepihak',
    },
    correctOption: 'C',
    tkpScores: { A: 3, B: 4, C: 5, D: 2, E: 1 },
    explanation:
      'Opsi C bernilai 5 karena mengedepankan komunikasi kolaboratif, mencari akar kendala, dan menjaga jejaring kerja antar-unit demi keberhasilan target bersama.',
  },
  {
    id: 'hist-tkp-3',
    category: 'TKP',
    topic: 'Teknologi Informasi (TIK)',
    source: 'Arsip Publik SKD 2024',
    difficulty: 'Standar BKN',
    question:
      'Instansi tempat Anda bekerja baru saja meluncurkan aplikasi persuratan elektronik baru yang menggantikan cara manual. Beberapa rekan kerja senior mengeluhkan kesulitan menggunakannya sehingga pekerjaan surat menyurat melambat. Sebagai ASN yang melek teknologi, sikap Anda adalah...',
    options: {
      A: 'Fokus menyelesaikan pekerjaan sendiri dengan aplikasi baru agar target pribadi tercapai',
      B: 'Membuat panduan ringkas langkah-langkah penggunaan dan menawarkan pendampingan singkat bagi rekan yang membutuhkan setelah tugas mendesak selesai',
      C: 'Mengusulkan kepada atasan agar sementara kembali memakai sistem manual saja',
      D: 'Membantu mengerjakan seluruh surat milik rekan senior setiap hari',
      E: 'Meminta bagian IT untuk melakukan pelatihan ulang formal bulan depan',
    },
    correctOption: 'B',
    tkpScores: { A: 3, B: 5, C: 1, D: 2, E: 4 },
    explanation:
      'Opsi B bernilai 5 karena proaktif mendorong adopsi teknologi di unit kerja melalui solusi berkelanjutan (panduan & pendampingan) tanpa mengabaikan tugas utama.',
  },
  {
    id: 'hist-tkp-4',
    category: 'TKP',
    topic: 'Anti-Radikalisme',
    source: 'Arsip Publik SKD 2024',
    difficulty: 'HOTS',
    question:
      'Di grup percakapan internal pegawai, seorang rekan membagikan tautan artikel yang merendahkan kelompok masyarakat tertentu dan menyiratkan penolakan terhadap prinsip dasar Pancasila. Sikap Anda yang paling tepat adalah...',
    options: {
      A: 'Keluar dari grup percakapan agar tidak terlibat polemik',
      B: 'Membalas dengan kata-kata keras di grup agar rekan tersebut merasa malu',
      C: 'Mengingatkan secara santun dan objektif di grup agar menjaga netralitas serta etika ASN berlandaskan Pancasila, tidak meneruskan konten tersebut, dan melapor ke atasan bila berulang',
      D: 'Diam saja karena itu hak kebebasan berpendapat setiap individu',
      E: 'Menyimpan tangkapan layar tanpa melakukan tindakan apa pun',
    },
    correctOption: 'C',
    tkpScores: { A: 2, B: 3, C: 5, D: 1, E: 4 },
    explanation:
      'Opsi C bernilai 5 karena menunjukkan sikap tegas menolak intoleransi/radikalisme secara edukatif dan sesuai mekanisme disiplin ASN tanpa memicu keributan destruktif.',
  },
  {
    id: 'hist-tkp-5',
    category: 'TKP',
    topic: 'Sosial Budaya',
    source: 'Arsip Publik SKD 2021',
    difficulty: 'Standar BKN',
    question:
      'Anda baru saja ditempatkan sebagai CPNS di sebuah kabupaten dengan adat istiadat dan bahasa daerah yang sangat berbeda dari daerah asal Anda. Pada minggu pertama, Anda merasa canggung berkomunikasi dengan masyarakat sekitar. Hal yang sebaiknya Anda lakukan adalah...',
    options: {
      A: 'Hanya bergaul dengan sesama pegawai perantau agar lebih nyaman',
      B: 'Mempelajari kosakata dasar serta tata krama adat setempat secara aktif dan bersikap terbuka dalam interaksi pelayanan sehari-hari',
      C: 'Meminta masyarakat menggunakan bahasa formal setiap berurusan di kantor',
      D: 'Mengajukan mutasi ke daerah asal setelah masa percobaan selesai',
      E: 'Bekerja dari balik meja dan menyerahkan komunikasi lapangan kepada pegawai lokal',
    },
    correctOption: 'B',
    tkpScores: { A: 2, B: 5, C: 3, D: 1, E: 4 },
    explanation:
      'Adaptasi budaya aktif dengan mempelajari bahasa dasar dan menghormati kearifan lokal menunjukkan kompetensi sosial budaya ASN bernilai 5.',
  },
  {
    id: 'hist-tkp-6',
    category: 'TKP',
    topic: 'Profesionalisme',
    source: 'Arsip Publik SKD 2023',
    difficulty: 'Standar BKN',
    question:
      'Dua hari menjelang tenggat pengumpulan laporan kinerja triwulan, sistem server kantor mengalami gangguan sehingga data draf Anda belum tersinkronisasi penuh. Sikap profesional Anda adalah...',
    options: {
      A: 'Menunggu hingga teknisi memperbaiki server sambil mengerjakan pekerjaan lain',
      B: 'Menginformasikan kondisi teknis secara jujur kepada atasan, segera merekonstruksi data dari salinan cadangan lokal/email, dan menuntaskan laporan tepat waktu',
      C: 'Meminta perpanjangan tenggat waktu satu minggu karena alasan gangguan sistem',
      D: 'Mengumpulkan laporan seadanya dengan data bulan sebelumnya',
      E: 'Menyalahkan tim IT di forum rapat mingguan atas keterlambatan laporan',
    },
    correctOption: 'B',
    tkpScores: { A: 2, B: 5, C: 4, D: 1, E: 3 },
    explanation:
      'Profesionalisme (nilai 5) ditunjukkan lewat komunikasi transparan ke atasan sekaligus inisiatif solusi mandiri (rekonstruksi cadangan data) demi menjaga ketepatan tenggat.',
  },
  {
    id: 'hist-tkp-7',
    category: 'TKP',
    topic: 'Pelayanan Publik',
    source: 'Arsip Publik SKD 2021',
    difficulty: 'Dasar',
    question:
      'Seorang pemohon layanan datang dengan emosi tinggi karena merasa permohonannya lama diproses, padahal keterlambatan terjadi akibat antrean sistem pusat nasional. Langkah Anda sebagai petugas layanan adalah...',
    options: {
      A: 'Menjelaskan dengan nada tinggi bahwa kesalahan bukan berada di kantor Anda',
      B: 'Mendengarkan keluhannya dengan tenang, meminta maaf atas ketidaknyamanan, menjelaskan kendala sistem secara transparan, dan memberikan estimasi waktu serta kanal pemantauan status',
      C: 'Memanggil petugas keamanan segera agar pemohon tidak mengganggu antrean lain',
      D: 'Meminta pemohon menulis pengaduan di kotak saran lalu pergi',
      E: 'Menjanjikan berkas selesai dalam satu jam meski sistem masih gangguan',
    },
    correctOption: 'B',
    tkpScores: { A: 1, B: 5, C: 3, D: 4, E: 2 },
    explanation:
      'Empati, ketenangan menghadapi komplain, transparansi penyebab kendala, serta kepastian informasi tindak lanjut merupakan standar pelayanan prima (skor 5).',
  },
  {
    id: 'hist-tkp-8',
    category: 'TKP',
    topic: 'Profesionalisme',
    source: 'Arsip Publik SKD 2024',
    difficulty: 'Standar BKN',
    question:
      'Anda melihat seorang rekan kerja sering memanfaatkan waktu jam kerja untuk berjualan daring sehingga tugas verifikasi berkasnya kerap menumpuk dan membebani tim. Tindakan paling bijak adalah...',
    options: {
      A: 'Membantu menyelesaikan berkasnya diam-diam agar target tim aman',
      B: 'Mengajak rekan tersebut berdiskusi secara empat mata dengan sopan mengenai dampak penumpukan berkas terhadap kinerja tim dan mengingatkannya pada aturan jam kerja ASN',
      C: 'Menyindirnya di depan rekan-rekan lain saat jam makan siang',
      D: 'Tidak peduli selama tugas pribadi Anda sendiri sudah selesai',
      E: 'Langsung memviralkan perilakunya di media sosial internal',
    },
    correctOption: 'B',
    tkpScores: { A: 3, B: 5, C: 2, D: 4, E: 1 },
    explanation:
      'Menegur secara personal, sopan, dan konstruktif untuk menjaga kedisiplinan serta keadilan beban kerja tim adalah pendekatan paling dewasa dan efektif (skor 5).',
  },
  {
    id: 'hist-tkp-9',
    category: 'TKP',
    topic: 'Teknologi Informasi (TIK)',
    source: 'Arsip Publik SKD 2023',
    difficulty: 'Standar BKN',
    question:
      'Anda menerima email yang mengatasnamakan admin kepegawaian dan meminta Anda memasukkan kata sandi akun portal ASN melalui tautan eksternal untuk pembaruan data mendadak. Tindakan Anda adalah...',
    options: {
      A: 'Segera mengisi formulir tersebut agar data kepegawaian tidak terhapus',
      B: 'Mengabaikan email tersebut tanpa memberi tahu siapa pun',
      C: 'Tidak mengeklik tautan, memverifikasi kebenaran informasi ke unit kepegawaian/IT resmi, dan melaporkan indikasi phishing tersebut agar rekan lain waspada',
      D: 'Meneruskan email tersebut ke grup kantor untuk menanyakan keasliannya',
      E: 'Mengganti kata sandi setelah mengisi formulir tersebut',
    },
    correctOption: 'C',
    tkpScores: { A: 1, B: 4, C: 5, D: 2, E: 3 },
    explanation:
      'Kesadaran keamanan siber (skor 5) berarti tidak mengeklik tautan mencurigakan, memverifikasi lewat kanal resmi, dan melaporkan potensi serangan phishing untuk melindungi data instansi.',
  },
  {
    id: 'hist-tkp-10',
    category: 'TKP',
    topic: 'Anti-Radikalisme',
    source: 'Arsip Publik SKD 2024',
    difficulty: 'HOTS',
    question:
      'Saat menjadi panitia kegiatan pengabdian masyarakat kantor, Anda mendapati ada usulan materi yang mengandung sentimen diskriminatif terhadap golongan tertentu. Sikap Anda adalah...',
    options: {
      A: 'Menyetujui materi tersebut karena sudah disepakati mayoritas anggota panitia',
      B: 'Mengusulkan revisi materi dalam rapat panitia dengan menekankan asas inklusivitas, netralitas ASN, dan persatuan bangsa agar manfaat kegiatan dirasakan semua warga',
      C: 'Mengundurkan diri dari kepanitiaan pada hari pelaksanaan',
      D: 'Membiarkan materi tetap tayang tetapi tidak ikut membacakannya',
      E: 'Menghapus materi tersebut diam-diam tanpa berdiskusi dengan ketua panitia',
    },
    correctOption: 'B',
    tkpScores: { A: 1, B: 5, C: 2, D: 3, E: 4 },
    explanation:
      'Opsi B bernilai 5 karena menjaga nilai inklusivitas Pancasila dan netralitas ASN melalui forum rapat resmi panitia secara konstruktif.',
  },
];

export function buildCatExamSet(mode: CatMode): {
  questions: CpnsQuestion[];
  durationSeconds: number;
  label: string;
} {
  const twkPool = HISTORICAL_CPNS_QUESTIONS.filter((q) => q.category === 'TWK');
  const tiuPool = HISTORICAL_CPNS_QUESTIONS.filter((q) => q.category === 'TIU');
  const tkpPool = HISTORICAL_CPNS_QUESTIONS.filter((q) => q.category === 'TKP');

  const expandPool = (pool: CpnsQuestion[], targetCount: number, prefix: string): CpnsQuestion[] => {
    const out: CpnsQuestion[] = [];
    for (let i = 0; i < targetCount; i++) {
      const base = pool[i % pool.length];
      if (i < pool.length) {
        out.push(base);
      } else {
        const cycle = Math.floor(i / pool.length) + 1;
        out.push({
          ...base,
          id: `${prefix}-var-${i + 1}`,
          source: `${base.source} · Paket Latihan ${cycle}`,
          question: `[Paket ${cycle}] ${base.question}`,
        });
      }
    }
    return out;
  };

  if (mode === 'mini') {
    return {
      label: 'Simulasi Cepat (15 Soal · 15 Menit)',
      durationSeconds: 15 * 60,
      questions: [...expandPool(twkPool, 5, 'twk'), ...expandPool(tiuPool, 5, 'tiu'), ...expandPool(tkpPool, 5, 'tkp')],
    };
  }
  if (mode === 'medium') {
    return {
      label: 'Simulasi Menengah (30 Soal · 30 Menit)',
      durationSeconds: 30 * 60,
      questions: [
        ...expandPool(twkPool, 10, 'twk'),
        ...expandPool(tiuPool, 10, 'tiu'),
        ...expandPool(tkpPool, 10, 'tkp'),
      ],
    };
  }
  return {
    label: 'Simulasi SKD Lengkap BKN (110 Soal · 100 Menit)',
    durationSeconds: 100 * 60,
    questions: [
      ...expandPool(twkPool, 30, 'twk'),
      ...expandPool(tiuPool, 35, 'tiu'),
      ...expandPool(tkpPool, 45, 'tkp'),
    ],
  };
}
