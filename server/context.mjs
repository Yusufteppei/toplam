import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
export const CONTEXT_QUESTIONS = JSON.parse(
  readFileSync(join(root, 'shared', 'context-questions.json'), 'utf8'),
);

export const CONTEXT_QUESTION_MAP = new Map(
  CONTEXT_QUESTIONS.map((question) => [question.key, question]),
);

function normalize(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ');
}

const EXTRA_ALIASES = {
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

export function normalizeContextAnswer(questionKey, rawValue) {
  const question = CONTEXT_QUESTION_MAP.get(questionKey);
  if (!question) return null;
  const input = normalize(rawValue);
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

export function normalizeContextPayload(input, ageYears) {
  const container =
    input && typeof input === 'object'
      ? input.context && typeof input.context === 'object'
        ? input.context
        : input
      : {};
  const consentRaw =
    input?.contextConsent ??
    input?.context_consent ??
    input?.consentForContext ??
    container.consentForContext;
  const consent = [true, 1, '1', 'true', 'yes'].includes(
    typeof consentRaw === 'string' ? consentRaw.trim().toLowerCase() : consentRaw,
  );
  const numericAge = Number(ageYears);
  const age18Plus = Number.isFinite(numericAge) && numericAge >= 18;
  const values = {};

  if (!consent) {
    return { consent: false, age18Plus, values };
  }

  for (const question of CONTEXT_QUESTIONS) {
    if (question.minAge > 0 && numericAge < question.minAge) continue;
    const rawValue =
      container[question.key] ??
      input?.[question.key] ??
      input?.[question.key.toUpperCase()];
    const value = normalizeContextAnswer(question.key, rawValue);
    if (value) values[question.key] = value;
  }

  return { consent: true, age18Plus, values };
}

export function coarseAgeGroup(ageYears) {
  const age = Number(ageYears);
  if (!Number.isFinite(age) || age < 18) return 'under_18';
  if (age <= 44) return '18-44';
  return '45+';
}

export function quarterKey(dateOrMonth) {
  const text = String(dateOrMonth ?? '');
  const [yearText, monthText] = text.slice(0, 7).split('-');
  const year = Number(yearText);
  const month = Number(monthText);
  if (!year || !month || month < 1 || month > 12) return null;
  return `${year}-Q${Math.ceil(month / 3)}`;
}
