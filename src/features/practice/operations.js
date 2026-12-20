/**
 * Registry of the operations the practice engine knows about. Adding a
 * new operation (per the brief's goal of "a skill seed, a question
 * generator, and (if needed) a new answer input type") means adding one
 * entry here — Practice.jsx itself doesn't need to change.
 */
import { ColumnQuestion } from './ColumnQuestion.jsx';
import { ShortDivisionQuestion } from './ShortDivisionQuestion.jsx';
import { LongDivisionQuestion } from './LongDivisionQuestion.jsx';
import { NumberQuestion } from './NumberQuestion.jsx';
import { FractionQuestion } from './FractionQuestion.jsx';
import { MultipleChoiceQuestion } from './MultipleChoiceQuestion.jsx';
import { buildAdditionLayout } from './layouts/addition.js';
import { buildSubtractionLayout } from './layouts/subtraction.js';
import { buildMultiplicationLayout } from './layouts/multiplication.js';
import { buildDivisionLayout } from './layouts/division.js';
import { buildLongDivisionLayout } from './layouts/longDivision.js';
import { generateAdditionQuestion } from './generators/addition.js';
import { generateSubtractionQuestion } from './generators/subtraction.js';
import { generateMultiplicationQuestion } from './generators/multiplication.js';
import { generateDivisionQuestion } from './generators/division.js';
import { generateLongDivisionQuestion } from './generators/longDivision.js';
import { generateMoneyAddPricesQuestion, centsToDollarString } from './generators/money.js';
import { generatePercentOfNumberQuestion } from './generators/percent.js';
import { generateFractionSimplifyQuestion, generateFractionAddLikeDenominatorsQuestion } from './generators/fraction.js';
import { generateDecimalAddQuestion, generateDecimalCompareQuestion } from './generators/decimal.js';
import { generateWordProblemAdditionQuestion } from './generators/wordProblem.js';
import { generateUnitConversionQuestion } from './generators/measurement.js';
import { generateElapsedTimeQuestion } from './generators/time.js';
import { explainAddition, explainSubtraction, explainMultiplication, explainDivision } from './workedSolution.js';

// Temporary, per instruction: division (both the short and long
// written methods) isn't ready yet, so every question-picking path --
// Practice.jsx's session setup and placementEngine.js's quiz cycle --
// filters OPERATIONS down to this set until division is revisited.
// Remove this export and its two call sites together to bring it back.
export const ENABLED_OPERATION_KEYS = new Set(['addition', 'subtraction', 'multiplication']);

export const OPERATIONS = [
  {
    key: 'addition',
    inputType: 'column',
    generate: (range = { min: 10, max: 99 }) => generateAdditionQuestion(range),
    buildLayout: (q) => buildAdditionLayout({ a: q.a, b: q.b }, { alwaysAskCarry: true }),
    promptJson: (q) => ({ a: q.a, b: q.b }),
    displayPrompt: (q) => `${q.a} + ${q.b}`,
    correctAnswer: (q) => q.columnAnswers,
    Component: ColumnQuestion,
    componentProps: (q, layout, correctAnswers) => ({
      a: q.a,
      b: q.b,
      operator: '+',
      stepBoxKind: 'carry',
      layout,
      correctAnswers,
    }),
    explain: (q) => explainAddition(q),
  },
  {
    key: 'subtraction',
    inputType: 'column',
    generate: (range = { min: 10, max: 99 }) => generateSubtractionQuestion(range),
    buildLayout: (q) => buildSubtractionLayout({ a: q.a, b: q.b }, { alwaysAskBorrow: true }),
    promptJson: (q) => ({ a: q.a, b: q.b }),
    displayPrompt: (q) => `${q.a} - ${q.b}`,
    correctAnswer: (q) => q.columnAnswers,
    Component: ColumnQuestion,
    componentProps: (q, layout, correctAnswers) => ({
      a: q.a,
      b: q.b,
      operator: '-',
      stepBoxKind: 'borrow',
      layout,
      correctAnswers,
    }),
    explain: (q) => explainSubtraction(q),
  },
  {
    key: 'multiplication',
    inputType: 'column',
    generate: (range = { min: 10, max: 99 }) => generateMultiplicationQuestion(range),
    buildLayout: (q) => buildMultiplicationLayout({ a: q.a, b: q.b }, { alwaysAskCarry: true }),
    promptJson: (q) => ({ a: q.a, b: q.b }),
    displayPrompt: (q) => `${q.a} x ${q.b}`,
    correctAnswer: (q) => q.columnAnswers,
    Component: ColumnQuestion,
    componentProps: (q, layout, correctAnswers) => ({
      a: q.a,
      b: q.b,
      operator: 'x',
      stepBoxKind: 'carry',
      layout,
      correctAnswers,
    }),
    explain: (q) => explainMultiplication(q),
  },
  {
    key: 'division',
    inputType: 'column',
    generate: (range = { min: 10, max: 99 }) => generateDivisionQuestion(range),
    buildLayout: (q) => buildDivisionLayout({ dividend: q.dividend, divisor: q.divisor }, { alwaysAskRemainder: true }),
    promptJson: (q) => ({ dividend: q.dividend, divisor: q.divisor }),
    displayPrompt: (q) => `${q.dividend} \u00F7 ${q.divisor}`,
    correctAnswer: (q) => q.columnAnswers,
    Component: ShortDivisionQuestion,
    componentProps: (q, layout, correctAnswers) => ({
      dividend: q.dividend,
      divisor: q.divisor,
      layout,
      correctAnswers,
    }),
    explain: (q) => explainDivision(q),
  },
  {
    key: 'long_division',
    inputType: 'column',
    generate: (range = { min: 100, max: 999 }) => generateLongDivisionQuestion(range),
    buildLayout: (q) => buildLongDivisionLayout(q.steps),
    promptJson: (q) => ({ dividend: q.dividend, divisor: q.divisor }),
    displayPrompt: (q) => `${q.dividend} \u00F7 ${q.divisor}`,
    correctAnswer: (q) => q.answer,
    Component: LongDivisionQuestion,
    componentProps: (q, layout, correctAnswers) => ({
      dividend: q.dividend,
      divisor: q.divisor,
      steps: q.steps,
      layout,
      correctAnswers,
    }),
    explain: (q) => [
      ...q.steps.map(
        (step, index) =>
          index === 0
            ? `Bring down ${step.broughtDown}: ${step.partial} \u00F7 ${q.divisor} = ${step.quotientDigit} remainder ${step.difference}.`
            : `Bring down the next digit, ${step.broughtDown}, to make ${step.partial}: ${step.partial} \u00F7 ${q.divisor} = ${step.quotientDigit} remainder ${step.difference}.`,
      ),
      `So ${q.dividend} \u00F7 ${q.divisor} = ${q.steps.map((s) => s.quotientDigit).join('')} remainder ${q.steps.at(-1).difference}.`,
    ],
  },
  {
    key: 'money_adding_prices',
    inputType: 'number',
    generate: () => generateMoneyAddPricesQuestion(),
    buildLayout: () => null,
    promptJson: (q) => ({ aCents: q.aCents, bCents: q.bCents }),
    displayPrompt: (q) => `$${centsToDollarString(q.aCents)} + $${centsToDollarString(q.bCents)}`,
    correctAnswer: (q) => q.answer,
    Component: NumberQuestion,
    componentProps: (q, layout, correctAnswers) => ({ correctAnswer: correctAnswers, unitPrefix: '$' }),
    explain: (q) => [
      `Add the dollars and cents: $${centsToDollarString(q.aCents)} + $${centsToDollarString(q.bCents)} = $${q.answer.value}`,
    ],
  },
  {
    key: 'percent_of_number',
    inputType: 'number',
    generate: () => generatePercentOfNumberQuestion(),
    buildLayout: () => null,
    promptJson: (q) => ({ number: q.number, percent: q.percent }),
    displayPrompt: (q) => `${q.percent}% of ${q.number}`,
    correctAnswer: (q) => q.answer,
    Component: NumberQuestion,
    componentProps: (q, layout, correctAnswers) => ({ correctAnswer: correctAnswers }),
    explain: (q) => [
      `${q.percent}% means ${q.percent} out of every 100.`,
      `${q.percent}% of ${q.number} = ${q.number} \u00D7 ${q.percent} \u00F7 100 = ${q.answer.value}`,
    ],
  },
  {
    key: 'fraction_simplify',
    inputType: 'fraction',
    generate: () => generateFractionSimplifyQuestion(),
    buildLayout: () => null,
    promptJson: (q) => ({ numerator: q.numerator, denominator: q.denominator }),
    displayPrompt: (q) => `Simplify ${q.numerator}/${q.denominator}`,
    correctAnswer: (q) => q.answer,
    Component: FractionQuestion,
    componentProps: (q, layout, correctAnswers) => ({ correctAnswer: correctAnswers }),
    explain: (q) => [
      `Find the largest number that divides evenly into both ${q.numerator} and ${q.denominator}.`,
      `${q.numerator}/${q.denominator} simplifies to ${q.answer.numerator}/${q.answer.denominator}.`,
    ],
  },
  {
    key: 'fraction_add_like_denominators',
    inputType: 'fraction',
    generate: () => generateFractionAddLikeDenominatorsQuestion(),
    buildLayout: () => null,
    promptJson: (q) => ({ n1: q.n1, n2: q.n2, denominator: q.denominator }),
    displayPrompt: (q) => `${q.n1}/${q.denominator} + ${q.n2}/${q.denominator}`,
    correctAnswer: (q) => q.answer,
    Component: FractionQuestion,
    componentProps: (q, layout, correctAnswers) => ({ correctAnswer: correctAnswers }),
    explain: (q) => [
      'The denominators already match, so add the numerators and keep the denominator the same.',
      `${q.n1}/${q.denominator} + ${q.n2}/${q.denominator} = ${q.answer.numerator}/${q.answer.denominator}`,
    ],
  },
  {
    key: 'decimal_add',
    inputType: 'number',
    generate: () => generateDecimalAddQuestion(),
    buildLayout: () => null,
    promptJson: (q) => ({ a: q.a, b: q.b }),
    displayPrompt: (q) => `${q.a} + ${q.b}`,
    correctAnswer: (q) => q.answer,
    Component: NumberQuestion,
    componentProps: (q, layout, correctAnswers) => ({ correctAnswer: correctAnswers }),
    explain: (q) => [`Line up the decimal points and add: ${q.a} + ${q.b} = ${q.answer.value}`],
  },
  {
    key: 'decimal_compare',
    inputType: 'multiple_choice',
    generate: () => generateDecimalCompareQuestion(),
    buildLayout: () => null,
    promptJson: (q) => ({ a: q.a, b: q.b }),
    displayPrompt: (q) => `Compare ${q.a} and ${q.b}`,
    correctAnswer: (q) => q.answer,
    Component: MultipleChoiceQuestion,
    componentProps: (q, layout, correctAnswers) => ({ options: q.options, correctAnswer: correctAnswers }),
    explain: (q) => [`${q.a} ${q.answer.choice} ${q.b}`],
  },
  {
    key: 'word_problem_addition',
    inputType: 'number',
    generate: () => generateWordProblemAdditionQuestion(),
    buildLayout: () => null,
    promptJson: (q) => ({ text: q.text }),
    displayPrompt: (q) => q.text,
    correctAnswer: (q) => q.answer,
    Component: NumberQuestion,
    componentProps: (q, layout, correctAnswers) => ({ correctAnswer: correctAnswers }),
    explain: (q) => [`Add the two numbers in the story: ${q.a} + ${q.b} = ${q.answer.value}`],
  },
  {
    key: 'measurement_convert_length',
    inputType: 'number',
    generate: () => generateUnitConversionQuestion(),
    buildLayout: () => null,
    promptJson: (q) => ({ amount: q.amount, fromUnit: q.fromUnit, toUnit: q.toUnit }),
    displayPrompt: (q) => `Convert ${q.amount} ${q.fromUnit} to ${q.toUnit}`,
    correctAnswer: (q) => q.answer,
    Component: NumberQuestion,
    componentProps: (q, layout, correctAnswers) => ({ correctAnswer: correctAnswers, unitSuffix: q.toUnit }),
    explain: (q) => [
      `1 ${q.fromUnit} = ${q.factor} ${q.toUnit}, so ${q.amount} ${q.fromUnit} = ${q.amount} \u00D7 ${q.factor} = ${q.answer.value} ${q.toUnit}`,
    ],
  },
  {
    key: 'time_elapsed_minutes',
    inputType: 'number',
    generate: () => generateElapsedTimeQuestion(),
    buildLayout: () => null,
    promptJson: (q) => ({ startClock: q.startClock, endClock: q.endClock }),
    displayPrompt: (q) => `From ${q.startClock} to ${q.endClock}, how many minutes passed?`,
    correctAnswer: (q) => q.answer,
    Component: NumberQuestion,
    componentProps: (q, layout, correctAnswers) => ({ correctAnswer: correctAnswers, unitSuffix: 'min' }),
    explain: (q) => [`From ${q.startClock} to ${q.endClock} is ${q.answer.value} minutes.`],
  },
];

export function getOperation(key) {
  const op = OPERATIONS.find((o) => o.key === key);
  if (!op) throw new Error(`Unknown operation: ${key}`);
  return op;
}

export function randomOperation(rng = Math.random) {
  return OPERATIONS[Math.floor(rng() * OPERATIONS.length)];
}
