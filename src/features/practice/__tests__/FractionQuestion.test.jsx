import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FractionQuestion } from '../FractionQuestion.jsx';

describe('FractionQuestion', () => {
  function setup() {
    const onSubmit = vi.fn();
    render(<FractionQuestion correctAnswer={{ numerator: '1', denominator: '2' }} onSubmit={onSubmit} />);
    return { onSubmit };
  }

  it('disables the check button until both parts are filled in', async () => {
    const user = userEvent.setup();
    setup();
    const checkButton = screen.getByRole('button', { name: /check my answer/i });
    expect(checkButton).toBeDisabled();

    await user.type(screen.getByLabelText('Numerator'), '1');
    expect(checkButton).toBeDisabled();
    await user.type(screen.getByLabelText('Denominator'), '2');
    expect(checkButton).toBeEnabled();
  });

  it('marks both parts correct when the fraction matches exactly', async () => {
    const user = userEvent.setup();
    const { onSubmit } = setup();

    await user.type(screen.getByLabelText('Numerator'), '1');
    await user.type(screen.getByLabelText('Denominator'), '2');
    await user.click(screen.getByRole('button', { name: /check my answer/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ values: { numerator: '1', denominator: '2' }, allCorrect: true }),
    );
    expect(screen.getByLabelText('Numerator')).toHaveClass('border-correct');
    expect(screen.getByLabelText('Denominator')).toHaveClass('border-correct');
  });

  it('an equivalent-but-different fraction is marked wrong (no equivalence acceptance yet)', async () => {
    const user = userEvent.setup();
    const { onSubmit } = setup();

    await user.type(screen.getByLabelText('Numerator'), '2');
    await user.type(screen.getByLabelText('Denominator'), '4');
    await user.click(screen.getByRole('button', { name: /check my answer/i }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ allCorrect: false }));
    expect(screen.getByLabelText('Numerator')).toHaveClass('border-almost');
    expect(screen.getByLabelText('Denominator')).toHaveClass('border-almost');
  });
});
