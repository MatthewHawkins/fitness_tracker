import { db } from './database';
import { defaultExercises, defaultWorkoutTypes } from './seedData';

let initialized = false;

export async function initializeDatabase(): Promise<void> {
  if (initialized) return;
  initialized = true;

  const exerciseCount = await db.exercises.count();
  if (exerciseCount === 0) {
    await db.exercises.bulkAdd(defaultExercises as never[]);
  } else {
    // One-time dedup: remove duplicate exercises by name+muscleGroup
    await deduplicateExercises();
  }

  const typeCount = await db.workoutTypes.count();
  if (typeCount === 0) {
    await db.workoutTypes.bulkAdd(defaultWorkoutTypes as never[]);
  } else {
    await deduplicateWorkoutTypes();
  }
}

async function deduplicateExercises(): Promise<void> {
  const all = await db.exercises.toArray();
  const seen = new Map<string, number>();
  const toDelete: number[] = [];
  for (const ex of all) {
    const key = `${ex.name}::${ex.muscleGroup}`;
    if (seen.has(key)) {
      toDelete.push(ex.id!);
    } else {
      seen.set(key, ex.id!);
    }
  }
  if (toDelete.length > 0) {
    await db.exercises.bulkDelete(toDelete);
  }
}

async function deduplicateWorkoutTypes(): Promise<void> {
  const all = await db.workoutTypes.toArray();
  const seen = new Map<string, number>();
  const toDelete: number[] = [];
  for (const wt of all) {
    if (seen.has(wt.name)) {
      toDelete.push(wt.id!);
    } else {
      seen.set(wt.name, wt.id!);
    }
  }
  if (toDelete.length > 0) {
    await db.workoutTypes.bulkDelete(toDelete);
  }
}
