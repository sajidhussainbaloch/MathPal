import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NumberQuestion } from '../NumberQuestion.jsx';

describe('NumberQuestion', () => {
  function setup(props = {}) {
    const onSubmit = vi.fn();
    render(<NumberQuestion correctAnswer={{ value: '7.25' }} onSubmit={onSubmit} {...props} />);
    return { onSubmit };
  }

  it('grades a correct answer, including differently-formatted but equal values', async () => {
    const user = userEvent.setup();
    const { onSubmit } = setup();

    await user.type(screen.getByLabelText('Your answer'), '7.250');
    await user.click(screen.getByRole('button', { name: /check my answer/i }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ values: { value: '7.250' }, allCorrect: true }),
    );
    expect(screen.getByLabelText('Your answer')).toHaveClass('border-correct');
  });

  it('marks a wrong answer in amber and reports allCorrect: false', async () => {
    const user = userEvent.setup();
    const { onSubmit } = setup();

    await user.type(screen.getByLabelText('Your answer'), '9');
    await user.click(screen.getByRole('button', { name: /check my answer/i }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ allCorrect: false }));
    expect(screen.getByLabelText('Your answer')).toHaveClass('border-almost');
  });

  it('disables the check button until something is typed', () => {
    setup();
    expect(screen.getByRole('button', { name: /check my answer/i })).toBeDisabled();
  });

  it('renders an optional unit prefix', () => {
    setup({ unitPrefix: '$' });
    expect(screen.getByText('$')).toBeInTheDocument();
  });
});
