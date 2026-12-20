import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ShortDivisionQuestion } from '../ShortDivisionQuestion.jsx';
import { buildDivisionLayout } from '../layouts/division.js';
import { computeColumnAnswers } from '../generators/division.js';

describe('ShortDivisionQuestion (84 / 7)', () => {
  function setup() {
    const layout = buildDivisionLayout({ dividend: 84, divisor: 7 }, { alwaysAskRemainder: true });
    const correctAnswers = computeColumnAnswers(84, 7);
    const onSubmit = vi.fn();
    render(
      <ShortDivisionQuestion dividend={84} divisor={7} layout={layout} correctAnswers={correctAnswers} onSubmit={onSubmit} />,
    );
    return { onSubmit };
  }

  it('shows the dividend digits in reading order under the bracket', () => {
    setup();
    expect(screen.getByText('8')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    // Two matches: the divisor itself, plus an aria-hidden duplicate used
    // only to align the quotient row with the bracket row below it.
    expect(screen.getAllByText('7').length).toBeGreaterThanOrEqual(1);
  });

  it('starts at the leftmost quotient digit, not the units', () => {
    setup();
    expect(screen.getByTestId('quotient_1')).toHaveFocus();
  });

  it('walks quotient -> remainder -> quotient -> final remainder and grades correctly', async () => {
    const user = userEvent.setup();
    const { onSubmit } = setup();

    expect(screen.getByTestId('quotient_1')).toHaveFocus();
    await user.keyboard('1'); // 84/7: tens digit of quotient is 1
    expect(screen.getByTestId('remainder_0')).toHaveFocus();
    await user.keyboard('1'); // remainder carried into the units step
    expect(screen.getByTestId('quotient_0')).toHaveFocus();
    await user.keyboard('2'); // units digit of quotient is 2
    expect(screen.getByTestId('remainder_final')).toHaveFocus();
    await user.keyboard('0'); // no remainder left over

    await user.click(screen.getByRole('button', { name: /check my answer/i }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ allCorrect: true }));
  });
});

describe('ShortDivisionQuestion (142 / 5, a 3-digit dividend with two inline remainder boxes)', () => {
  // Regression test: the first live run of this component (never
  // exercised in a browser before) revealed that a remainder box's
  // column was being mismatched against the wrong digit -- only visible
  // with a dividend long enough to need more than one inline remainder
  // box. This only checks box order/values (what RTL can see), not the
  // vertical alignment fix for columns with no remainder box, which
  // needs an actual browser to verify.
  function setup() {
    const layout = buildDivisionLayout({ dividend: 142, divisor: 5 }, { alwaysAskRemainder: true });
    const correctAnswers = computeColumnAnswers(142, 5);
    const onSubmit = vi.fn();
    render(
      <ShortDivisionQuestion dividend={142} divisor={5} layout={layout} correctAnswers={correctAnswers} onSubmit={onSubmit} />,
    );
    return { onSubmit };
  }

  it('walks both remainder boxes in order and grades correctly', async () => {
    const user = userEvent.setup();
    const { onSubmit } = setup();

    expect(screen.getByTestId('quotient_2')).toHaveFocus();
    await user.keyboard('0'); // 142/5: hundreds digit of quotient is 0 (1 < 5)
    expect(screen.getByTestId('remainder_1')).toHaveFocus();
    await user.keyboard('1'); // remainder carried into the tens step
    expect(screen.getByTestId('quotient_1')).toHaveFocus();
    await user.keyboard('2'); // tens digit of quotient is 2
    expect(screen.getByTestId('remainder_0')).toHaveFocus();
    await user.keyboard('4'); // remainder carried into the units step
    expect(screen.getByTestId('quotient_0')).toHaveFocus();
    await user.keyboard('8'); // units digit of quotient is 8
    expect(screen.getByTestId('remainder_final')).toHaveFocus();
    await user.keyboard('2'); // 142 = 5 * 28 + 2

    await user.click(screen.getByRole('button', { name: /check my answer/i }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ allCorrect: true }));
  });
});
