import Dexie, { type Table } from 'dexie';
import type { Exercise, Workout, WorkoutType } from '../../types';

export class FitTrackDB extends Dexie {
  workoutTypes!: Table<WorkoutType, number>;
  exercises!: Table<Exercise, number>;
  workouts!: Table<Workout, number>;

  constructor() {
    super('FitTrackDB');

    this.version(1).stores({
      workoutTypes: '++id, name, category, createdAt',
      exercises: '++id, name, muscleGroup, category',
      workouts: '++id, workoutTypeId, date, isCompleted',
    });
  }
}

export const db = new FitTrackDB();
