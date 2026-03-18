import type { GeneratedWorkout, GeneratedExercise } from '../../types';

interface AIWorkoutResponse {
  exercises: Array<{
    exerciseName: string;
    sets: Array<{
      setNumber: number;
      targetReps?: number;
      targetWeight?: number;
      targetDuration?: number;
      targetDistance?: number;
    }>;
    notes?: string;
  }>;
  rationale: string;
}

export function parseAIResponse(
  raw: string,
  workoutTypeId: number
): GeneratedWorkout {
  // Strip markdown code fences if the model wraps it
  let cleaned = raw.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
  }

  const parsed: AIWorkoutResponse = JSON.parse(cleaned);

  if (!parsed.exercises || !Array.isArray(parsed.exercises)) {
    throw new Error('Invalid AI response: missing exercises array');
  }

  const exercises: GeneratedExercise[] = parsed.exercises.map((ex) => ({
    exerciseName: ex.exerciseName,
    sets: ex.sets.map((s) => ({
      setNumber: s.setNumber,
      targetReps: s.targetReps,
      targetWeight: s.targetWeight,
      targetDuration: s.targetDuration,
      targetDistance: s.targetDistance,
    })),
    notes: ex.notes,
  }));

  return {
    workoutTypeId,
    exercises,
    rationale: parsed.rationale || '',
    generatedAt: new Date(),
  };
}
