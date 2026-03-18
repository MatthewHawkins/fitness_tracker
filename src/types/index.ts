// ─── Enums & Literals ────────────────────────────────────────

export type WorkoutCategory = 'weights' | 'cardio' | 'custom';
export type WeightUnit = 'lbs' | 'kg';
export type DistanceUnit = 'miles' | 'km';

// ─── User Preferences ───────────────────────────────────────

export interface UserPreferences {
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
  restTimerDefault: number; // seconds
  aiProvider: 'claude' | 'openai' | 'none';
  aiApiKey: string;
}

// ─── Workout Types ──────────────────────────────────────────

export interface CustomMetric {
  name: string;
  unit: string;
}

export interface WorkoutType {
  id?: number;
  name: string;
  category: WorkoutCategory;
  customMetrics: CustomMetric[];
  createdAt: Date;
}

// ─── Exercise Library ───────────────────────────────────────

export interface Exercise {
  id?: number;
  name: string;
  muscleGroup: string;
  category: WorkoutCategory;
  isCustom: boolean;
}

// ─── Sets & Exercise Entries (used within a workout) ────────

export interface WorkoutSet {
  setNumber: number;
  reps?: number;
  weight?: number;
  duration?: number;   // seconds
  distance?: number;
  rpe?: number;        // rate of perceived exertion (1-10)
  completed: boolean;
  notes?: string;
  customValues?: Record<string, number>;
}

export interface WorkoutExercise {
  exerciseId: number;
  exerciseName: string;
  sets: WorkoutSet[];
  notes?: string;
}

// ─── Completed Workout ──────────────────────────────────────

export interface Workout {
  id?: number;
  workoutTypeId: number;
  workoutTypeName: string;
  date: Date;
  startTime: Date;
  endTime?: Date;
  duration?: number;    // minutes
  exercises: WorkoutExercise[];
  notes?: string;
  isCompleted: boolean;
}

// ─── AI Generated Workout ───────────────────────────────────

export interface GeneratedSet {
  setNumber: number;
  targetReps?: number;
  targetWeight?: number;
  targetDuration?: number;
  targetDistance?: number;
  customValues?: Record<string, number>;
}

export interface GeneratedExercise {
  exerciseId?: number;
  exerciseName: string;
  sets: GeneratedSet[];
  notes?: string;
}

export interface GeneratedWorkout {
  workoutTypeId: number;
  exercises: GeneratedExercise[];
  rationale: string;
  generatedAt: Date;
}

// ─── AI Provider Interface ──────────────────────────────────

export interface WorkoutGenerationRequest {
  workoutType: WorkoutType;
  recentWorkouts: Workout[];
  userNotes: string;
  preferences: UserPreferences;
}

export interface AIProvider {
  generateWorkout(request: WorkoutGenerationRequest): Promise<GeneratedWorkout>;
}
