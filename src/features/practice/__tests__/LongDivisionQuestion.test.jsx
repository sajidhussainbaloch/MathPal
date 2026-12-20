import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LongDivisionQuestion } from '../LongDivisionQuestion.jsx';
import { buildLongDivisionLayout } from '../layouts/longDivision.js';
import { computeLongDivisionSteps, answersFromSteps } from '../generators/longDivision.js';

describe('LongDivisionQuestion (245 / 4)', () => {
  function setup() {
    const steps = computeLongDivisionSteps(245, 4);
    const layout = buildLongDivisionLayout(steps);
    const correctAnswers = answersFromSteps(steps);
    const onSubmit = vi.fn();
    render(
      <LongDivisionQuestion
        dividend={245}
        divisor={4}
        steps={steps}
        layout={layout}
        correctAnswers={correctAnswers}
        onSubmit={onSubmit}
      />,
    );
    return { onSubmit };
  }

  it('shows the dividend and product digits as given text, not just input boxes', () => {
    setup();
    // "2", "4" and "5" each appear more than once (dividend digits, the
    // divisor, and the pre-filled product digits all share these
    // values) -- this only checks they're rendered at all, not layout.
    expect(screen.getAllByText('2').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('4').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('5').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('24')).not.toBeInTheDocument(); // product digits render as separate single-digit cells
  });

  it('starts at the first quotient digit', () => {
    setup();
    expect(screen.getByTestId('quotient_0')).toHaveFocus();
  });

  it('walks quotient -> difference -> quotient -> final remainder and grades correctly', async () => {
    const user = userEvent.setup();
    const { onSubmit } = setup();

    expect(screen.getByTestId('quotient_0')).toHaveFocus();
    await user.keyboard('6'); // 24 / 4 = 6
    expect(screen.getByTestId('diff_0')).toHaveFocus();
    await user.keyboard('0'); // 24 - 24 = 0
    expect(screen.getByTestId('quotient_1')).toHaveFocus();
    await user.keyboard('1'); // bring down 5 -> 5 / 4 = 1
    expect(screen.getByTestId('diff_1')).toHaveFocus();
    await user.keyboard('1'); // 5 - 4 = 1, the final remainder

    await user.click(screen.getByRole('button', { name: /check my answer/i }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ allCorrect: true }));
  });

  it('marks a wrong digit as wrong without blocking submission', async () => {
    const user = userEvent.setup();
    const { onSubmit } = setup();

    await user.keyboard('5'); // wrong: should be 6
    await user.keyboard('0');
    await user.keyboard('1');
    await user.keyboard('1');
    await user.click(screen.getByRole('button', { name: /check my answer/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        allCorrect: false,
        statuses: expect.objectContaining({ quotient_0: 'wrong', diff_0: 'correct' }),
      }),
    );
  });
});

describe('LongDivisionQuestion (3 / 5, a dividend smaller than the divisor)', () => {
  it('is a single step with quotient 0 and the dividend itself as the remainder', async () => {
    const user = userEvent.setup();
    const steps = computeLongDivisionSteps(3, 5);
    const layout = buildLongDivisionLayout(steps);
    const correctAnswers = answersFromSteps(steps);
    const onSubmit = vi.fn();
    render(
      <LongDivisionQuestion
        dividend={3}
        divisor={5}
        steps={steps}
        layout={layout}
        correctAnswers={correctAnswers}
        onSubmit={onSubmit}
      />,
    );

    expect(screen.getByTestId('quotient_0')).toHaveFocus();
    await user.keyboard('0');
    expect(screen.getByTestId('diff_0')).toHaveFocus();
    await user.keyboard('3');

    await user.click(screen.getByRole('button', { name: /check my answer/i }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ allCorrect: true }));
  });
});
