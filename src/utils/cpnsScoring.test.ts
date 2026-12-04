import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCurriculumCompletionPct,
  CpnsQuestion,
  evaluateCatExam,
  getProportionalPassingGrade,
} from './cpnsScoring';

function makeQuestion(id: string, category: 'TWK' | 'TIU' | 'TKP'): CpnsQuestion {
  return {
    id,
    category,
    topic: 'Umum',
    source: 'Arsip Publik',
    difficulty: 'Standar BKN',
    question: `Pertanyaan ${id}`,
    options: { A: 'A', B: 'B', C: 'C', D: 'D', E: 'E' },
    correctOption: 'A',
    tkpScores: category === 'TKP' ? { A: 5, B: 4, C: 3, D: 2, E: 1 } : undefined,
    explanation: 'Penjelasan',
  };
}

test('official full SKD passing grades match KemenPAN-RB thresholds (65, 80, 166)', () => {
  assert.equal(getProportionalPassingGrade('TWK', 30), 65);
  assert.equal(getProportionalPassingGrade('TIU', 35), 80);
  assert.equal(getProportionalPassingGrade('TKP', 45), 166);
});

test('evaluateCatExam calculates TWK/TIU +5 and TKP 1-5 scores and detects passing status', () => {
  const questions: CpnsQuestion[] = [
    ...Array.from({ length: 30 }, (_, i) => makeQuestion(`twk-${i}`, 'TWK')),
    ...Array.from({ length: 35 }, (_, i) => makeQuestion(`tiu-${i}`, 'TIU')),
    ...Array.from({ length: 45 }, (_, i) => makeQuestion(`tkp-${i}`, 'TKP')),
  ];

  const answers: Record<string, 'A' | 'B'> = {};
  // 14 correct TWK = 70 (>=65)
  for (let i = 0; i < 14; i++) answers[`twk-${i}`] = 'A';
  for (let i = 14; i < 30; i++) answers[`twk-${i}`] = 'B';
  // 16 correct TIU = 80 (>=80)
  for (let i = 0; i < 16; i++) answers[`tiu-${i}`] = 'A';
  // 45 TKP all B (score 4 each = 180 >= 166)
  for (let i = 0; i < 45; i++) answers[`tkp-${i}`] = 'B';

  const result = evaluateCatExam({
    mode: 'full',
    questions,
    answers,
    durationSeconds: 3200,
  });

  assert.equal(result.twk.score, 70);
  assert.equal(result.twk.passed, true);
  assert.equal(result.tiu.score, 80);
  assert.equal(result.tiu.passed, true);
  assert.equal(result.tkp.score, 180);
  assert.equal(result.tkp.passed, true);
  assert.equal(result.totalScore, 330);
  assert.equal(result.passedAllThresholds, true);
});

test('evaluateCatExam fails overall when one subtest misses passing grade', () => {
  const questions: CpnsQuestion[] = [
    ...Array.from({ length: 5 }, (_, i) => makeQuestion(`twk-${i}`, 'TWK')),
    ...Array.from({ length: 5 }, (_, i) => makeQuestion(`tiu-${i}`, 'TIU')),
    ...Array.from({ length: 5 }, (_, i) => makeQuestion(`tkp-${i}`, 'TKP')),
  ];
  const answers: Record<string, 'A' | 'B'> = {
    'twk-0': 'A',
    'twk-1': 'A',
    'twk-2': 'A', // 15/25 pass
    'tiu-0': 'B', // 0/25 fail
    'tkp-0': 'A',
    'tkp-1': 'A',
    'tkp-2': 'A',
    'tkp-3': 'A', // 20/25 pass
  };

  const result = evaluateCatExam({ mode: 'mini', questions, answers, durationSeconds: 300 });
  assert.equal(result.twk.passed, true);
  assert.equal(result.tiu.passed, false);
  assert.equal(result.passedAllThresholds, false);
  assert.equal(result.weakestCategory, 'TIU');
});

test('calculateCurriculumCompletionPct handles deduplication and bounds', () => {
  assert.equal(calculateCurriculumCompletionPct(13, ['a', 'a', 'b']), 15);
  assert.equal(calculateCurriculumCompletionPct(0, ['a']), 0);
});
