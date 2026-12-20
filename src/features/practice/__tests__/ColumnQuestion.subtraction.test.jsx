import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ColumnQuestion } from '../ColumnQuestion.jsx';
import { buildSubtractionLayout } from '../layouts/subtraction.js';
import { computeColumnAnswers } from '../generators/subtraction.js';

describe('ColumnQuestion reused for subtraction (52 - 38)', () => {
  it('walks units -> borrow -> tens and grades correctly', async () => {
    const user = userEvent.setup();
    const layout = buildSubtractionLayout({ a: 52, b: 38 }, { alwaysAskBorrow: true });
    const correctAnswers = computeColumnAnswers(52, 38);
    const onSubmit = vi.fn();

    render(
      <ColumnQuestion
        a={52}
        b={38}
        operator="-"
        stepBoxKind="borrow"
        layout={layout}
        correctAnswers={correctAnswers}
        onSubmit={onSubmit}
      />,
    );

    expect(screen.getByTestId('digit_0')).toHaveFocus();
    await user.keyboard('4'); // 52-38=14, units digit 4
    expect(screen.getByTestId('borrow_1')).toHaveFocus();
    await user.keyboard('1'); // borrowed from tens
    expect(screen.getByTestId('digit_1')).toHaveFocus();
    await user.keyboard('1'); // tens digit 1

    await user.click(screen.getByRole('button', { name: /check my answer/i }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ allCorrect: true }));
  });
});
