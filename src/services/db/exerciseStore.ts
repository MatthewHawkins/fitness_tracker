import { db } from './database';
import type { Exercise } from '../../types';

export async function getAllExercises(): Promise<Exercise[]> {
  return db.exercises.orderBy('name').toArray();
}

export async function getExercisesByCategory(category: string): Promise<Exercise[]> {
  return db.exercises.where('category').equals(category).sortBy('name');
}

export async function getExercisesByMuscleGroup(muscleGroup: string): Promise<Exercise[]> {
  return db.exercises.where('muscleGroup').equals(muscleGroup).sortBy('name');
}

export async function addExercise(exercise: Omit<Exercise, 'id'>): Promise<number> {
  return db.exercises.add(exercise as Exercise);
}

export async function getMuscleGroups(): Promise<string[]> {
  const exercises = await db.exercises.toArray();
  const groups = new Set(exercises.map(e => e.muscleGroup));
  return Array.from(groups).sort();
}
