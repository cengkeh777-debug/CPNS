export type SubtestCategory = 'TWK' | 'TIU' | 'TKP';
export type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';
export type CatMode = 'mini' | 'medium' | 'full';

export interface CpnsQuestion {
  id: string;
  category: SubtestCategory;
  topic: string;
  source: string;
  difficulty: 'Dasar' | 'Standar BKN' | 'HOTS';
  question: string;
  options: Record<OptionKey, string>;
  correctOption: OptionKey;
  tkpScores?: Record<OptionKey, number>;
  explanation: string;
}

export interface SubtestBreakdown {
  category: SubtestCategory;
  questionCount: number;
  answeredCount: number;
  correctOrMaxCount: number;
  score: number;
  maxScore: number;
  passingGrade: number;
  passed: boolean;
  accuracyPct: number;
}

export interface CatAnalysisResult {
  mode: CatMode;
  totalQuestions: number;
  answeredQuestions: number;
  twk: SubtestBreakdown;
  tiu: SubtestBreakdown;
  tkp: SubtestBreakdown;
  totalScore: number;
  maxTotalScore: number;
  passedAllThresholds: boolean;
  durationSeconds: number;
  weakestCategory: SubtestCategory;
  recommendations: string[];
}

export const OFFICIAL_SKD_PASSING_GRADES = {
  TWK: { max: 150, passing: 65, questions: 30 },
  TIU: { max: 175, passing: 80, questions: 35 },
  TKP: { max: 225, passing: 166, questions: 45 },
} as const;

export function getProportionalPassingGrade(category: SubtestCategory, questionCount: number): number {
  if (questionCount <= 0) return 0;
  const spec = OFFICIAL_SKD_PASSING_GRADES[category];
  if (questionCount === spec.questions) {
    return spec.passing;
  }
  const ratio = spec.passing / spec.max;
  const maxForCount = questionCount * 5;
  return Math.ceil(maxForCount * ratio);
}

export function evaluateCatExam(params: {
  mode: CatMode;
  questions: CpnsQuestion[];
  answers: Record<string, OptionKey | undefined>;
  durationSeconds: number;
}): CatAnalysisResult {
  const { mode, questions, answers, durationSeconds } = params;

  const grouped: Record<SubtestCategory, CpnsQuestion[]> = {
    TWK: [],
    TIU: [],
    TKP: [],
  };
  for (const q of questions) {
    grouped[q.category].push(q);
  }

  const scoreSubtest = (category: SubtestCategory): SubtestBreakdown => {
    const list = grouped[category];
    let answeredCount = 0;
    let correctOrMaxCount = 0;
    let score = 0;

    for (const q of list) {
      const selected = answers[q.id];
      if (!selected) continue;
      answeredCount += 1;

      if (category === 'TKP') {
        const pts = q.tkpScores ? (q.tkpScores[selected] ?? 1) : selected === q.correctOption ? 5 : 2;
        score += pts;
        if (pts === 5) correctOrMaxCount += 1;
      } else {
        if (selected === q.correctOption) {
          score += 5;
          correctOrMaxCount += 1;
        }
      }
    }

    const maxScore = list.length * 5;
    const passingGrade = getProportionalPassingGrade(category, list.length);
    const passed = list.length === 0 ? true : score >= passingGrade;
    const accuracyPct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

    return {
      category,
      questionCount: list.length,
      answeredCount,
      correctOrMaxCount,
      score,
      maxScore,
      passingGrade,
      passed,
      accuracyPct,
    };
  };

  const twk = scoreSubtest('TWK');
  const tiu = scoreSubtest('TIU');
  const tkp = scoreSubtest('TKP');

  const totalScore = twk.score + tiu.score + tkp.score;
  const maxTotalScore = twk.maxScore + tiu.maxScore + tkp.maxScore;
  const answeredQuestions = twk.answeredCount + tiu.answeredCount + tkp.answeredCount;
  const passedAllThresholds = twk.passed && tiu.passed && tkp.passed;

  const subtests = [twk, tiu, tkp].filter((s) => s.questionCount > 0);
  const weakest = subtests.reduce((prev, curr) => (curr.accuracyPct < prev.accuracyPct ? curr : prev), subtests[0]);

  const recommendations: string[] = [];
  if (!twk.passed) {
    recommendations.push(
      `Skor TWK (${twk.score}/${twk.passingGrade}) masih di bawah ambang batas. Fokus ulang pada Pilar Negara (UUD 1945, Pancasila) dan Bahasa Indonesia baku.`
    );
  }
  if (!tiu.passed) {
    recommendations.push(
      `Skor TIU (${tiu.score}/${tiu.passingGrade}) perlu ditingkatkan. Latih pola deret angka, silogisme, dan perbandingan kuantitatif dengan target < 45 detik per soal.`
    );
  }
  if (!tkp.passed) {
    recommendations.push(
      `Skor TKP (${tkp.score}/${tkp.passingGrade}) belum mencapai ambang batas. Biasakan memilih opsi bernilai 5 yang proaktif, berorientasi pelayanan publik, dan sesuai SOP.`
    );
  }
  if (answeredQuestions < questions.length) {
    recommendations.push(
      `Terdapat ${questions.length - answeredQuestions} soal kosong. Pada CAT BKN tidak ada pengurangan nilai salah—pastikan semua soal terisi sebelum waktu habis.`
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      `Seluruh subtes melampaui ambang batas (${totalScore}/${maxTotalScore}). Pertahankan konsistensi latihan soal HOTS dan manajemen waktu pada ${weakest.category}.`
    );
  }

  return {
    mode,
    totalQuestions: questions.length,
    answeredQuestions,
    twk,
    tiu,
    tkp,
    totalScore,
    maxTotalScore,
    passedAllThresholds,
    durationSeconds: Math.max(0, Math.round(durationSeconds)),
    weakestCategory: weakest?.category ?? 'TIU',
    recommendations,
  };
}

export function calculateCurriculumCompletionPct(
  totalModules: number,
  completedModuleIds: string[]
): number {
  if (totalModules <= 0) return 0;
  const uniqueCompleted = new Set(completedModuleIds);
  return Math.min(100, Math.round((uniqueCompleted.size / totalModules) * 100));
}
