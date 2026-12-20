import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ColumnQuestion } from '../ColumnQuestion.jsx';
import { buildAdditionLayout } from '../layouts/addition.js';
import { computeColumnAnswers } from '../generators/addition.js';

describe('ColumnQuestion (addition, 47 + 38)', () => {
  function setup() {
    const layout = buildAdditionLayout({ a: 47, b: 38 }, { alwaysAskCarry: true });
    const correctAnswers = computeColumnAnswers(47, 38);
    const onSubmit = vi.fn();
    render(<ColumnQuestion a={47} b={38} layout={layout} correctAnswers={correctAnswers} onSubmit={onSubmit} />);
    return { onSubmit };
  }

  it('starts with the units box focused', () => {
    setup();
    expect(screen.getByTestId('digit_0')).toHaveFocus();
  });

  it('typing a digit moves focus to the carry box, then the tens box', async () => {
    const user = userEvent.setup();
    setup();

    const units = screen.getByTestId('digit_0');
    const carry = screen.getByTestId('carry_1');
    const tens = screen.getByTestId('digit_1');

    expect(units).toHaveFocus();
    await user.keyboard('5');
    expect(carry).toHaveFocus();
    expect(units).toHaveValue('5');

    await user.keyboard('1');
    expect(tens).toHaveFocus();
    expect(carry).toHaveValue('1');

    await user.keyboard('8');
    expect(tens).toHaveValue('8');
  });

  it('marks every box correct and calls onSubmit when the full answer is right', async () => {
    const user = userEvent.setup();
    const { onSubmit } = setup();

    await user.keyboard('518');
    const checkButton = screen.getByRole('button', { name: /check my answer/i });
    await user.click(checkButton);

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ allCorrect: true }),
    );
    expect(screen.getByTestId('digit_0')).toHaveClass('border-correct');
    expect(screen.getByTestId('carry_1')).toHaveClass('border-correct');
    expect(screen.getByTestId('digit_1')).toHaveClass('border-correct');
  });

  it('marks a wrong box in amber, not harsh red, and reports allCorrect: false', async () => {
    const user = userEvent.setup();
    const { onSubmit } = setup();

    await user.keyboard('519'); // tens digit wrong (should be 8)
    await user.click(screen.getByRole('button', { name: /check my answer/i }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ allCorrect: false }));
    expect(screen.getByTestId('digit_1')).toHaveClass('border-almost');
  });

  it('backspace on an empty box moves back to the previous box', async () => {
    const user = userEvent.setup();
    setup();

    await user.keyboard('5'); // moves to carry_1
    expect(screen.getByTestId('carry_1')).toHaveFocus();
    await user.keyboard('{Backspace}'); // carry_1 is empty -> moves back to digit_0
    expect(screen.getByTestId('digit_0')).toHaveFocus();
    expect(screen.getByTestId('digit_0')).toHaveValue('5');
  });
});
