import { randomInt } from '../../../lib/mathUtils.js';

const CONVERSIONS = [
  { fromUnit: 'm', toUnit: 'cm', factor: 100 },
  { fromUnit: 'cm', toUnit: 'mm', factor: 10 },
  { fromUnit: 'km', toUnit: 'm', factor: 1000 },
  { fromUnit: 'kg', toUnit: 'g', factor: 1000 },
  { fromUnit: 'l', toUnit: 'ml', factor: 1000 },
];

/**
 * Converts a whole-number amount from a larger unit to a smaller one
 * (always multiplying, never dividing -- division-based conversions,
 * e.g. cm to m, are a later addition since they usually need rounding
 * or fraction handling).
 *
 * @param {{ rng?: () => number }} [options]
 */
export function generateUnitConversionQuestion({ rng = Math.random } = {}) {
  const conversion = CONVERSIONS[Math.floor(rng() * CONVERSIONS.length)];
  const amount = randomInt(1, 20, rng);
  return {
    amount,
    fromUnit: conversion.fromUnit,
    toUnit: conversion.toUnit,
    factor: conversion.factor,
    answer: { value: String(amount * conversion.factor) },
  };
}
