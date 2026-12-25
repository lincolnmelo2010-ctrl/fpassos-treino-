import { describe, expect, it } from 'vitest';
import { EXERCISE_CATALOG } from '@/lib/exercise-catalog';
import { getExerciseDisplayName } from '@/i18n/exercise-names';
import { getExerciseNotesDisplay } from '@/i18n/exercise-notes';
import { getTrainingDisplayName } from '@/i18n/training-names';
import { programTemplates } from '@/lib/programs/templates';
import { localizeProgramTemplate } from '@/i18n/program-templates';
import { generatedProgramSchema } from '@/lib/schemas/program-generation';
import { localeForCookieHeader } from '@/i18n/config';
import { demoAnswer } from '@/lib/llm/demo';

describe('FPassos Brazilian Portuguese presentation', () => {
  it('translates all original starter exercise names and technique notes while keeping the catalog intact', () => {
    for (const exercise of EXERCISE_CATALOG) {
      expect(getExerciseDisplayName(exercise.name, 'pt')).not.toBe(exercise.name);
      expect(getExerciseNotesDisplay(exercise.notes!, 'pt')).not.toBe(exercise.notes);
      expect(getExerciseNotesDisplay(exercise.notes!, 'en')).toBe(exercise.notes);
    }
    expect(getExerciseNotesDisplay('Minha anotação personalizada', 'pt')).toBe('Minha anotação personalizada');
    expect(getExerciseNotesDisplay('Custom English note', 'pt')).toBe('Custom English note');
  });

  it('localizes all built-in templates without changing exercise identity or prescriptions', () => {
    for (const template of programTemplates) {
      const original = JSON.stringify(template);
      const localized = localizeProgramTemplate(template, 'pt');
      expect(localized.summary).not.toBe(template.summary);
      expect(localized.attribution).not.toBe(template.attribution);
      expect(localized.program.description).not.toBe(template.program.description);
      expect(localized.program.phase).not.toBe(template.program.phase);
      expect(generatedProgramSchema.safeParse(localized.program).success).toBe(true);
      expect(localized.slug).toBe(template.slug);
      expect(localized.program.workouts).toHaveLength(template.program.workouts.length);
      localized.program.workouts.forEach((workout, i) => {
        const originalWorkout = template.program.workouts[i]!;
        expect(workout.name).not.toBe(originalWorkout.name);
        expect(workout.dayOfWeek).toBe(originalWorkout.dayOfWeek);
        expect(workout.exercises).toHaveLength(originalWorkout.exercises.length);
        workout.exercises.forEach((exercise, j) => {
          const initial = originalWorkout.exercises[j]!;
          expect({ ...exercise, notes: initial.notes }).toEqual({ ...initial, notes: initial.notes });
          if (initial.notes) expect(exercise.notes).not.toBe(initial.notes);
        });
      });
      expect(JSON.stringify(template)).toBe(original);
      expect(localizeProgramTemplate(template, 'en')).toBe(template);
    }
  });

  it('recognizes all built-in workout names and phases already saved in the database', () => {
    for (const template of programTemplates) {
      expect(getTrainingDisplayName(template.program.phase, 'pt')).not.toBe(template.program.phase);
      for (const workout of template.program.workouts) {
        expect(getTrainingDisplayName(workout.name, 'pt')).not.toBe(workout.name);
      }
    }
  });

  it('defaults to Portuguese but respects language preference without altering auth cookies', () => {
    expect(localeForCookieHeader(null)).toBe('pt');
    expect(localeForCookieHeader('gymcoach-session=not-a-language; gymcoach.locale=en')).toBe('en');
    expect(localeForCookieHeader('gymcoach.locale=invalid')).toBe('pt');
  });

  it('localizes the demo coach, program and today-draft, preserving machine-readable contracts', () => {
    const messages = [{ role: 'user' as const, content: 'Treino' }];
    const request = { system: 'Return a SINGLE JSON object.', messages };
    const en = generatedProgramSchema.parse(JSON.parse(demoAnswer(request)));
    const pt = generatedProgramSchema.parse(JSON.parse(demoAnswer({ ...request, locale: 'pt' })));
    expect(pt.phase).toBe('Hipertrofia');
    expect(generatedProgramSchema.safeParse(pt).success).toBe(true);
    expect(pt.workouts.flatMap(w => w.exercises)
      .map(exercise => ({...exercise, notes: undefined}))).toEqual(
      en.workouts.flatMap(w => w.exercises)
      .map(exercise => ({...exercise, notes: undefined})),
    );
    expect(demoAnswer({ system: 'Chat', messages, locale: 'pt' })).toContain('supino');
    const debrief = demoAnswer({ system: 'Produce <adjustments>', messages, locale: 'pt' });
    expect(debrief).toContain('Resumo semanal');
    expect(debrief).toContain('"exerciseName": "Barbell bench press"');
    const today = JSON.parse(demoAnswer({ system: '', messages, locale: 'pt', task: 'today-workout' }));
    expect(today.name).toBe('Corpo inteiro - 45 min');
  });
});
