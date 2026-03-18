import type { Exercise, WorkoutType } from '../../types';

export const defaultExercises: Omit<Exercise, 'id'>[] = [
  // Chest
  { name: 'Bench Press', muscleGroup: 'Chest', category: 'weights', isCustom: false },
  { name: 'Incline Bench Press', muscleGroup: 'Chest', category: 'weights', isCustom: false },
  { name: 'Dumbbell Fly', muscleGroup: 'Chest', category: 'weights', isCustom: false },
  { name: 'Push-ups', muscleGroup: 'Chest', category: 'weights', isCustom: false },
  { name: 'Cable Crossover', muscleGroup: 'Chest', category: 'weights', isCustom: false },

  // Back
  { name: 'Barbell Row', muscleGroup: 'Back', category: 'weights', isCustom: false },
  { name: 'Pull-ups', muscleGroup: 'Back', category: 'weights', isCustom: false },
  { name: 'Lat Pulldown', muscleGroup: 'Back', category: 'weights', isCustom: false },
  { name: 'Seated Cable Row', muscleGroup: 'Back', category: 'weights', isCustom: false },
  { name: 'Deadlift', muscleGroup: 'Back', category: 'weights', isCustom: false },

  // Shoulders
  { name: 'Overhead Press', muscleGroup: 'Shoulders', category: 'weights', isCustom: false },
  { name: 'Lateral Raise', muscleGroup: 'Shoulders', category: 'weights', isCustom: false },
  { name: 'Front Raise', muscleGroup: 'Shoulders', category: 'weights', isCustom: false },
  { name: 'Face Pull', muscleGroup: 'Shoulders', category: 'weights', isCustom: false },
  { name: 'Arnold Press', muscleGroup: 'Shoulders', category: 'weights', isCustom: false },

  // Arms
  { name: 'Barbell Curl', muscleGroup: 'Arms', category: 'weights', isCustom: false },
  { name: 'Hammer Curl', muscleGroup: 'Arms', category: 'weights', isCustom: false },
  { name: 'Tricep Pushdown', muscleGroup: 'Arms', category: 'weights', isCustom: false },
  { name: 'Skull Crusher', muscleGroup: 'Arms', category: 'weights', isCustom: false },
  { name: 'Dumbbell Curl', muscleGroup: 'Arms', category: 'weights', isCustom: false },

  // Legs
  { name: 'Squat', muscleGroup: 'Legs', category: 'weights', isCustom: false },
  { name: 'Leg Press', muscleGroup: 'Legs', category: 'weights', isCustom: false },
  { name: 'Romanian Deadlift', muscleGroup: 'Legs', category: 'weights', isCustom: false },
  { name: 'Leg Curl', muscleGroup: 'Legs', category: 'weights', isCustom: false },
  { name: 'Leg Extension', muscleGroup: 'Legs', category: 'weights', isCustom: false },
  { name: 'Calf Raise', muscleGroup: 'Legs', category: 'weights', isCustom: false },
  { name: 'Lunges', muscleGroup: 'Legs', category: 'weights', isCustom: false },
  { name: 'Bulgarian Split Squat', muscleGroup: 'Legs', category: 'weights', isCustom: false },

  // Core
  { name: 'Plank', muscleGroup: 'Core', category: 'weights', isCustom: false },
  { name: 'Hanging Leg Raise', muscleGroup: 'Core', category: 'weights', isCustom: false },
  { name: 'Cable Crunch', muscleGroup: 'Core', category: 'weights', isCustom: false },
  { name: 'Ab Wheel Rollout', muscleGroup: 'Core', category: 'weights', isCustom: false },

  // Cardio
  { name: 'Running', muscleGroup: 'Cardio', category: 'cardio', isCustom: false },
  { name: 'Cycling', muscleGroup: 'Cardio', category: 'cardio', isCustom: false },
  { name: 'Rowing', muscleGroup: 'Cardio', category: 'cardio', isCustom: false },
  { name: 'Elliptical', muscleGroup: 'Cardio', category: 'cardio', isCustom: false },
  { name: 'Jump Rope', muscleGroup: 'Cardio', category: 'cardio', isCustom: false },
  { name: 'Swimming', muscleGroup: 'Cardio', category: 'cardio', isCustom: false },
  { name: 'Stair Climber', muscleGroup: 'Cardio', category: 'cardio', isCustom: false },
];

export const defaultWorkoutTypes: Omit<WorkoutType, 'id'>[] = [
  { name: 'Upper Body Push', category: 'weights', customMetrics: [], createdAt: new Date() },
  { name: 'Upper Body Pull', category: 'weights', customMetrics: [], createdAt: new Date() },
  { name: 'Legs', category: 'weights', customMetrics: [], createdAt: new Date() },
  { name: 'Full Body', category: 'weights', customMetrics: [], createdAt: new Date() },
  { name: 'Cardio', category: 'cardio', customMetrics: [], createdAt: new Date() },
];
