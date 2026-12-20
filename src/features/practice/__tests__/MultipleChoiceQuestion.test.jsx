import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MultipleChoiceQuestion } from '../MultipleChoiceQuestion.jsx';

describe('MultipleChoiceQuestion', () => {
  function setup() {
    const onSubmit = vi.fn();
    render(<MultipleChoiceQuestion options={['<', '=', '>']} correctAnswer={{ choice: '<' }} onSubmit={onSubmit} />);
    return { onSubmit };
  }

  it('renders one button per option', () => {
    setup();
    expect(screen.getByRole('button', { name: 'Choose <' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose =' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose >' })).toBeInTheDocument();
  });

  it('grades the correct choice immediately, with no separate check step', async () => {
    const user = userEvent.setup();
    const { onSubmit } = setup();

    await user.click(screen.getByRole('button', { name: 'Choose <' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ values: { choice: '<' }, allCorrect: true }),
    );
    expect(screen.getByRole('button', { name: 'Choose <' })).toHaveClass('border-correct');
  });

  it('marks a wrong choice in amber and reports allCorrect: false', async () => {
    const user = userEvent.setup();
    const { onSubmit } = setup();

    await user.click(screen.getByRole('button', { name: 'Choose >' }));

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ allCorrect: false }));
    expect(screen.getByRole('button', { name: 'Choose >' })).toHaveClass('border-almost');
  });

  it('disables every option once a choice has been made', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: 'Choose <' }));

    expect(screen.getByRole('button', { name: 'Choose <' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Choose =' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Choose >' })).toBeDisabled();
  });
});
