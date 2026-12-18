import contextQuestions from '../../shared/context-questions.json';
import type { ContextQuestion } from '../types';

export const CONTEXT_QUESTIONS = contextQuestions as ContextQuestion[];
export const CONTEXT_QUESTION_MAP = new Map(
  CONTEXT_QUESTIONS.map((question) => [question.key, question]),
);

function normalize(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const EXTRA_ALIASES: Record<string, Record<string, string>> = {
  tobacco_use: {
    yes: 'current',
    no: 'never',
    ex: 'former',
    'prefer not to say': 'prefer_not_to_say',
  },
  alcohol_use: {
    yes: 'occasional',
    no: 'never',
    sometimes: 'occasional',
    'prefer not to say': 'prefer_not_to_say',
  },
  last_exercise: {
    yesterday: '2_3_days',
    'this week': 'within_week',
    'last week': 'within_week',
    none: 'never',
    'prefer not to say': 'prefer_not_to_say',
  },
  sleep_hours: {
    'less than 5': 'under_5',
    '5 6': '5_6',
    '7 8': '7_8',
    'more than 8': '9_plus',
    'prefer not to say': 'prefer_not_to_say',
  },
  last_intercourse: {
    'within 7 days': 'within_week',
    '7 days': 'within_week',
    '8 30 days': 'within_month',
    'last month': 'within_month',
    '1 6 months': 'one_to_six_months',
    'more than 6 months': 'over_six_months',
    none: 'never',
    'prefer not to say': 'prefer_not_to_say',
  },
  recent_new_partner: {
    'prefer not to say': 'prefer_not_to_say',
  },
};

export function normalizeContextAnswer(
  questionKey: string,
  rawValue: unknown,
): string | null {
  const question = CONTEXT_QUESTION_MAP.get(questionKey);
  if (!question) return null;
  const input = normalize(String(rawValue ?? ''));
  if (!input) return null;
  for (const answer of question.answers) {
    if (
      normalize(answer.value) === input ||
      normalize(answer.label) === input
    ) {
      return answer.value;
    }
  }
  const alias = EXTRA_ALIASES[questionKey]?.[input];
  return alias && question.answers.some((answer) => answer.value === alias)
    ? alias
    : null;
}

export function contextAnswerLabel(questionKey: string, answerKey: string): string {
  return (
    CONTEXT_QUESTION_MAP.get(questionKey)?.answers.find(
      (answer) => answer.value === answerKey,
    )?.label ?? answerKey
  );
}

export function normalizeConsent(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  return ['yes', 'true', '1', 'y', 'consented'].includes(
    String(value ?? '').trim().toLowerCase(),
  );
}
