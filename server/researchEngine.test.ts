import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifySourceUrl,
  evaluateSourceCompliance,
  ResearchEngineStore,
  validatePublicSourceUrl,
} from './researchEngine';

test('validatePublicSourceUrl blocks SSRF private/loopback addresses and accepts public HTTPS', () => {
  assert.equal(validatePublicSourceUrl('http://127.0.0.1:3000/admin').valid, false);
  assert.equal(validatePublicSourceUrl('http://169.254.169.254/latest/meta-data').valid, false);
  assert.equal(validatePublicSourceUrl('http://localhost/test').valid, false);
  assert.equal(validatePublicSourceUrl('file:///etc/passwd').valid, false);

  const ok = validatePublicSourceUrl('https://jdih.bkn.go.id/peraturan');
  assert.equal(ok.valid, true);
  assert.equal(ok.normalizedUrl, 'https://jdih.bkn.go.id/peraturan');
});

test('classifySourceUrl prioritizes BKN, JDIH PANRB, JDIH BKN, SSCASN, and CAT BKN', () => {
  assert.deepEqual(classifySourceUrl('https://www.bkn.go.id/berita'), {
    classification: 'bkn_official',
    priorityRank: 1,
  });
  assert.deepEqual(classifySourceUrl('https://jdih.menpan.go.id/'), {
    classification: 'jdih_panrb',
    priorityRank: 2,
  });
  assert.deepEqual(classifySourceUrl('https://jdih.bkn.go.id/'), {
    classification: 'jdih_bkn',
    priorityRank: 3,
  });
  assert.deepEqual(classifySourceUrl('https://sscasn.bkn.go.id/'), {
    classification: 'sscasn',
    priorityRank: 4,
  });
  assert.deepEqual(classifySourceUrl('https://cat.bkn.go.id/'), {
    classification: 'cat_bkn',
    priorityRank: 5,
  });
});

test('evaluateSourceCompliance rejects leaked material and restricts commercial copyright to summary-only', () => {
  const leaked = evaluateSourceCompliance({
    text: 'Kumpulan bocoran soal asli CPNS 2026 dokumen rahasia',
    sourceClassification: 'educational_research',
    originalPublicationEvidence: 'Forum anonim',
    channel: 'historical_published',
  });
  assert.equal(leaked.rejectedConfidential, true);
  assert.equal(leaked.copyrightStatus, 'restricted_confidential');

  const commercial = evaluateSourceCompliance({
    text: 'Tryout modul berbayar. All rights reserved. Dilarang memperbanyak tanpa izin.',
    sourceClassification: 'educational_research',
    originalPublicationEvidence: 'Penerbit komersial',
    channel: 'historical_published',
  });
  assert.equal(commercial.rejectedConfidential, false);
  assert.equal(commercial.copyrightStatus, 'summary_only');
  assert.equal(commercial.summaryOnly, true);
  assert.ok(!commercial.authenticityLabel.includes('Soal Asli BKN') || commercial.authenticityLabel.includes('Bukan Soal Asli BKN'));
});

test('unofficial sources are never labeled as original BKN examination questions', () => {
  const res = evaluateSourceCompliance({
    text: 'Contoh latihan TWK Pancasila',
    sourceClassification: 'public_educational',
    originalPublicationEvidence: 'Blog belajar mahasiswa',
    channel: 'historical_published',
  });
  assert.ok(res.authenticityLabel.includes('Bukan Soal Asli BKN'));
});

test('ResearchEngineStore deduplicates identical items, enforces summaryOnly stripping, and publishes approved updates', () => {
  const store = new ResearchEngineStore();

  const firstIngest = store.ingestCandidateItems([
    {
      channel: 'historical_published',
      category: 'TWK',
      topic: 'Pancasila',
      title: 'Latihan Publik Sila 5',
      summary: 'Ringkasan pembahasan keadilan sosial.',
      question: 'Apa contoh pengamalan sila ke-5?',
      options: { A: 'A', B: 'B', C: 'C', D: 'D', E: 'E' },
      correctOption: 'A',
      explanation: 'Pembahasan singkat.',
      sourceTitle: 'Portal Edukasi Terbuka',
      sourceUrl: 'https://edukasi.example.ac.id/twk',
      publicationDate: '2024-07-01',
      examinationYear: 2024,
      originalPublicationEvidence: 'Dipublikasikan bebas oleh himpunan mahasiswa.',
      requestedCopyrightStatus: 'summary_only',
    },
  ]);

  assert.equal(firstIngest.added.length, 1);
  // Summary-only strips verbatim question text
  assert.equal(firstIngest.added[0].summaryOnly, true);
  assert.equal(firstIngest.added[0].question, undefined);

  // Duplicate ingest is skipped
  const duplicateIngest = store.ingestCandidateItems([
    {
      channel: 'historical_published',
      category: 'TWK',
      topic: 'Pancasila',
      title: 'Latihan Publik Sila 5',
      summary: 'Ringkasan pembahasan keadilan sosial.',
      sourceTitle: 'Portal Edukasi Terbuka',
      sourceUrl: 'https://edukasi.example.ac.id/twk',
      publicationDate: '2024-07-01',
      examinationYear: 2024,
      originalPublicationEvidence: 'Dipublikasikan bebas oleh himpunan mahasiswa.',
      requestedCopyrightStatus: 'summary_only',
    },
  ]);
  assert.equal(duplicateIngest.added.length, 0);
  assert.equal(duplicateIngest.duplicateSkippedCount, 1);

  // Approve and publish
  const approved = store.reviewItem(firstIngest.added[0].id, 'approved');
  assert.equal(approved?.verificationStatus, 'approved');
  const pub = store.publishApprovedItems();
  assert.equal(pub.publishedCount, 1);
  assert.ok(store.getPublishedItems().some((i) => i.id === firstIngest.added[0].id));
});

test('weekly monitor is due initially and waits 7 days after completion', () => {
  const store = new ResearchEngineStore();
  const t0 = Date.UTC(2026, 11, 1);
  assert.equal(store.isWeeklyCheckDue(t0), true);
  store.markWeeklyRunCompleted(t0);
  assert.equal(store.isWeeklyCheckDue(t0 + 2 * 24 * 60 * 60 * 1000), false);
  assert.equal(store.isWeeklyCheckDue(t0 + 7 * 24 * 60 * 60 * 1000), true);
});
