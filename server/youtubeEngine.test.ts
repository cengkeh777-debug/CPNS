import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyCpnsVideoTopic,
  evaluateArithmeticExpression,
  INITIAL_VIDEO_LESSONS,
  parseYouTubeAtomFeed,
  REGISTERED_YOUTUBE_CHANNELS,
  resolveQuestionAuthenticityLabel,
  validatePublicYouTubeVideoUrl,
  validateVideoLessonStructure,
  verifyLessonCalculations,
  verifyNumericCalculation,
  YouTubeLearningStore,
} from './youtubeEngine';

test('registered channels match Privat Al Faiz and Sang Tutor with supplementary status', () => {
  assert.equal(REGISTERED_YOUTUBE_CHANNELS.length, 2);
  const privat = REGISTERED_YOUTUBE_CHANNELS.find((c) => c.channelId === 'UCAe69wlClVVHexL0l0gdHKQ');
  const sang = REGISTERED_YOUTUBE_CHANNELS.find((c) => c.channelId === 'UCvTmhU44LWsrw_xOLscYUhg');
  assert.ok(privat);
  assert.ok(sang);
  assert.equal(privat.name, 'Privat Al Faiz');
  assert.equal(privat.url, 'https://www.youtube.com/@PrivatAlFaiz');
  assert.equal(sang.name, 'Sang Tutor');
  assert.equal(sang.url, 'https://www.youtube.com/@SangTutor');
  assert.equal(privat.authorityStatus, 'supplementary_reference');
  assert.equal(sang.authorityStatus, 'supplementary_reference');
});

test('validatePublicYouTubeVideoUrl normalizes public YouTube URLs and rejects restricted or non-YouTube URLs', () => {
  const watch = validatePublicYouTubeVideoUrl('https://www.youtube.com/watch?v=Lwu8PiV4cp0&t=30s');
  assert.equal(watch.valid, true);
  assert.equal(watch.videoId, 'Lwu8PiV4cp0');
  assert.equal(watch.canonicalUrl, 'https://www.youtube.com/watch?v=Lwu8PiV4cp0');

  const shortLink = validatePublicYouTubeVideoUrl('https://youtu.be/md8ZxCujBFk?si=abc');
  assert.equal(shortLink.valid, true);
  assert.equal(shortLink.videoId, 'md8ZxCujBFk');

  const shorts = validatePublicYouTubeVideoUrl('https://www.youtube.com/shorts/PBlw8oNCfbU');
  assert.equal(shorts.valid, true);
  assert.equal(shorts.videoId, 'PBlw8oNCfbU');

  const badDomain = validatePublicYouTubeVideoUrl('https://example.com/watch?v=Lwu8PiV4cp0');
  assert.equal(badDomain.valid, false);

  const members = validatePublicYouTubeVideoUrl('https://www.youtube.com/watch?v=Lwu8PiV4cp0&note=members-only');
  assert.equal(members.valid, false);
});

test('classifyCpnsVideoTopic categorizes TWK, TIU, and TKP accurately', () => {
  const twk = classifyCpnsVideoTopic('EMPAT KONSENSUS KEBANGSAAN | UUD 1945 & BELA NEGARA');
  assert.equal(twk.category, 'TWK');

  const tiu = classifyCpnsVideoTopic('SOAL TIU DERET ANGKA DAN PERBANDINGAN KUANTITATIF');
  assert.equal(tiu.category, 'TIU');

  const tkp = classifyCpnsVideoTopic('BEDAH TKP PELAYANAN PUBLIK DAN ANTI RADIKALISME');
  assert.equal(tkp.category, 'TKP');
});

test('parseYouTubeAtomFeed parses Atom XML entries and skips members-only entries', () => {
  const sampleXml = `<?xml version="1.0" encoding="UTF-8"?>
  <feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
    <entry>
      <yt:videoId>Lwu8PiV4cp0</yt:videoId>
      <title>PART 68 | EMPAT KONSENSUS KEBANGSAAN | TWK CPNS</title>
      <published>2026-12-02T02:51:47+00:00</published>
      <media:group>
        <media:thumbnail url="https://i1.ytimg.com/vi/Lwu8PiV4cp0/hqdefault.jpg" />
        <media:description>Pembahasan Pancasila dan UUD 1945 untuk SKD CPNS.</media:description>
      </media:group>
    </entry>
    <entry>
      <yt:videoId>abc12345678</yt:videoId>
      <title>VIDEO KHUSUS ANGGOTA (Members-Only)</title>
      <published>2026-12-01T00:00:00+00:00</published>
      <media:group>
        <media:description>Video khusus anggota berbayar.</media:description>
      </media:group>
    </entry>
  </feed>`;

  const parsed = parseYouTubeAtomFeed(sampleXml, REGISTERED_YOUTUBE_CHANNELS[1]);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].videoId, 'Lwu8PiV4cp0');
  assert.equal(parsed[0].category, 'TWK');
  assert.equal(parsed[0].channelName, 'Sang Tutor');
});

test('evaluateArithmeticExpression and verifyNumericCalculation verify TIU calculations safely without eval', () => {
  const eval1 = evaluateArithmeticExpression('(27 / (15 - 6)) * (6 + 10 + 15)');
  assert.equal(eval1.ok, true);
  assert.equal(eval1.value, 93);

  const pct = evaluateArithmeticExpression('250 * 20% + 10^2');
  assert.equal(pct.ok, true);
  assert.equal(pct.value, 150);

  const okCheck = verifyNumericCalculation('(70 / (8 + 12 + 15)) * (15 - 8)', 14);
  assert.equal(okCheck.verified, true);
  assert.equal(okCheck.computedResult, 14);

  const badCheck = verifyNumericCalculation('12 * 5', 55);
  assert.equal(badCheck.verified, false);
  assert.equal(badCheck.computedResult, 60);

  const unsafeExpr = evaluateArithmeticExpression('process.exit(1)');
  assert.equal(unsafeExpr.ok, false);
});

test('question authenticity labels never call creator or AI questions original BKN questions', () => {
  const creatorLabel = resolveQuestionAuthenticityLabel('creator_discussed');
  const aiLabel = resolveQuestionAuthenticityLabel('ai_original');
  const officialLabel = resolveQuestionAuthenticityLabel('official_publication');

  assert.ok(creatorLabel.includes('Bukan Soal Asli BKN'));
  assert.ok(aiLabel.includes('Bukan Soal Asli BKN'));
  assert.ok(officialLabel.includes('Terverifikasi Publikasi Resmi'));
});

test('all seeded video lessons pass A-L completeness and programmatic math verification', () => {
  assert.ok(INITIAL_VIDEO_LESSONS.length >= 4);
  const store = new YouTubeLearningStore();
  for (const lesson of store.getLessons()) {
    verifyLessonCalculations(lesson);
    const validation = validateVideoLessonStructure(lesson);
    assert.equal(
      validation.complete,
      true,
      `Lesson ${lesson.id} missing: ${validation.missingFields.join(', ')}`
    );
    for (const ex of lesson.lesson.workedExamples) {
      for (const check of ex.mathChecks ?? []) {
        assert.equal(check.verified, true, `Math check failed in ${lesson.id}: ${check.note}`);
      }
    }
    for (const q of lesson.lesson.originalPracticeQuestions) {
      for (const check of q.mathChecks ?? []) {
        assert.equal(check.verified, true, `Question math check failed in ${lesson.id}: ${check.note}`);
      }
    }
  }
});
