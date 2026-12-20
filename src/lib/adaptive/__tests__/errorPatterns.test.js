import { describe, it, expect } from 'vitest';
import { classifyStepErrors, countErrorKeys } from '../errorPatterns.js';

describe('classifyStepErrors', () => {
  it('maps a wrong carry box to forgot_carry for addition', () => {
    const keys = classifyStepErrors('addition', [{ step: 'carry_1', expected: '1', given: '0' }]);
    expect(keys).toEqual(['forgot_carry']);
  });

  it('maps a wrong digit box to a fact error, per operation', () => {
    expect(classifyStepErrors('addition', [{ step: 'digit_0', expected: '5', given: '4' }])).toEqual([
      'addition_fact_error',
    ]);
    expect(classifyStepErrors('subtraction', [{ step: 'digit_0', expected: '5', given: '4' }])).toEqual([
      'subtraction_fact_error',
    ]);
    expect(classifyStepErrors('multiplication', [{ step: 'digit_0', expected: '5', given: '4' }])).toEqual([
      'multiplication_table_error',
    ]);
  });

  it('maps a wrong borrow box to wrong_borrow for subtraction', () => {
    expect(classifyStepErrors('subtraction', [{ step: 'borrow_1', expected: '1', given: '0' }])).toEqual([
      'wrong_borrow',
    ]);
  });

  it('maps division quotient/remainder boxes to their own error keys', () => {
    expect(classifyStepErrors('division', [{ step: 'quotient_0', expected: '2', given: '1' }])).toEqual([
      'division_fact_error',
    ]);
    expect(classifyStepErrors('division', [{ step: 'remainder_0', expected: '1', given: '0' }])).toEqual([
      'remainder_tracking_error',
    ]);
  });

  it('returns multiple keys for multiple wrong boxes, including duplicates', () => {
    const keys = classifyStepErrors('addition', [
      { step: 'carry_1', expected: '1', given: '0' },
      { step: 'digit_1', expected: '8', given: '7' },
      { step: 'carry_2', expected: '1', given: '0' },
    ]);
    expect(keys).toEqual(['forgot_carry', 'addition_fact_error', 'forgot_carry']);
  });

  it('returns an empty array for an unknown operation', () => {
    expect(classifyStepErrors('geometry', [{ step: 'digit_0', expected: '1', given: '2' }])).toEqual([]);
  });
});

describe('countErrorKeys', () => {
  it('collapses repeated keys into counts', () => {
    expect(countErrorKeys(['forgot_carry', 'forgot_carry', 'addition_fact_error'])).toEqual({
      forgot_carry: 2,
      addition_fact_error: 1,
    });
  });

  it('returns an empty object for no errors', () => {
    expect(countErrorKeys([])).toEqual({});
  });
});
