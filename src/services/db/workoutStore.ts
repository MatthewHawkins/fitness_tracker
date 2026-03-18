import { db } from './database';
import type { Workout, WorkoutType } from '../../types';

export async function getAllWorkoutTypes(): Promise<WorkoutType[]> {
  return db.workoutTypes.orderBy('name').toArray();
}

export async function addWorkoutType(type: Omit<WorkoutType, 'id'>): Promise<number> {
  return db.workoutTypes.add(type as WorkoutType);
}

export async function deleteWorkoutType(id: number): Promise<void> {
  await db.workoutTypes.delete(id);
}

export async function getRecentWorkoutsByType(
  workoutTypeId: number,
  limit = 5
): Promise<Workout[]> {
  const workouts = await db.workouts
    .where('workoutTypeId')
    .equals(workoutTypeId)
    .reverse()
    .sortBy('date');
  return workouts.filter(w => w.isCompleted).slice(0, limit);
}

export async function saveWorkout(workout: Omit<Workout, 'id'>): Promise<number> {
  return db.workouts.add(workout as Workout);
}

export async function updateWorkout(id: number, changes: Partial<Workout>): Promise<void> {
  await db.workouts.update(id, changes);
}

export async function getWorkoutById(id: number): Promise<Workout | undefined> {
  return db.workouts.get(id);
}

export async function getAllWorkouts(): Promise<Workout[]> {
  return db.workouts.orderBy('date').reverse().toArray();
}
