import { describe, expect, it } from 'vitest';
import { validationMessage } from '@/i18n/validation-errors';
import { programInputSchema } from '@/lib/schemas/program';
import { exerciseInputSchema } from '@/lib/schemas/exercise';

describe('Brazilian Portuguese form validation', () => {
  it('translates the shared program name and phase failures without modifying schema contracts', () => {
    const result = programInputSchema.safeParse({ name: '', phase: '' });
    expect(result.success).toBe(false);
    if (result.success) throw new Error('Expected invalid form');
    const original = result.error.issues.map((issue) => issue.message);
    expect(original).toEqual(['Name required', 'Phase required']);
    expect(original.map((message) => validationMessage(message, 'pt'))).toEqual([
      'Informe o nome.', 'Informe a fase.',
    ]);
    expect(original.map((message) => validationMessage(message, 'en'))).toEqual(original);
  });

  it('keeps the original numeric limit and translates default Zod messages', () => {
    const result = exerciseInputSchema.safeParse({
      name: 'Exercício', muscleGroup: 'CHEST', category: 'COMPOUND', defaultRestSec: 14,
    });
    expect(result.success).toBe(false);
    if (result.success) throw new Error('Expected invalid rest');
    const error = result.error.issues.find((issue) => issue.path[0] === 'defaultRestSec')?.message;
    expect(validationMessage(error, 'pt')).toBe('Informe um valor maior ou igual a 15.');
    expect(validationMessage('String must contain at most 120 character(s)', 'pt')).toBe('Use no máximo 120 caracteres.');
    expect(validationMessage('Reps max must be >= reps min', 'pt')).toContain('repetições');
  });
});
