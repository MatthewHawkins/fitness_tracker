import { db } from './database';
import type { Exercise, Workout, WorkoutType, WorkoutExercise, WorkoutSet } from '../../types';

// ─── Helpers ────────────────────────────────────────────────

function sets(count: number, reps: number, weight: number): WorkoutSet[] {
  return Array.from({ length: count }, (_, i) => ({
    setNumber: i + 1, reps, weight, completed: true,
  }));
}

function varSets(...entries: [number, number][]): WorkoutSet[] {
  return entries.map(([reps, weight], i) => ({
    setNumber: i + 1, reps, weight, completed: true,
  }));
}

function bwSets(count: number, reps: number): WorkoutSet[] {
  return Array.from({ length: count }, (_, i) => ({
    setNumber: i + 1, reps, completed: true,
  }));
}

function ex(name: string, s: WorkoutSet[], notes?: string): WorkoutExercise {
  return { exerciseId: 0, exerciseName: name, sets: s, notes };
}

function daysBefore(daysAgo: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(8, 0, 0, 0);
  return d;
}

function workout(
  typeId: number, typeName: string, daysAgo: number,
  exercises: WorkoutExercise[], duration: number, notes?: string
): Omit<Workout, 'id'> {
  const date = daysBefore(daysAgo);
  return {
    workoutTypeId: typeId,
    workoutTypeName: typeName,
    date,
    startTime: date,
    endTime: new Date(date.getTime() + duration * 60000),
    duration,
    exercises,
    notes,
    isCompleted: true,
  };
}

// ─── Weight notation guide ──────────────────────────────────
// Barbell: 45 bar + (plates per side * 2). "45+35" = 45 + 160 = 205
// SM (Smith Machine): plates per side * 2 (no bar). "45+25" = 140
// Machine plate-loaded: plates per side * 2. "45+25" = 140
// Cable/Machine stack: direct number
// "5 plates" / "5x45" = 225 total plate weight
// "2p+5" = 2 plates(90) + 5 = 95 on machine

export async function loadTestData(): Promise<number> {
  // ─── Create workout types ──────────────────────────────────
  await db.workoutTypes.clear();
  const quadsId = await db.workoutTypes.add({
    name: 'Quads', category: 'weights', customMetrics: [], createdAt: new Date(),
  } as WorkoutType);
  const pushId = await db.workoutTypes.add({
    name: 'Push', category: 'weights', customMetrics: [], createdAt: new Date(),
  } as WorkoutType);
  const glutesId = await db.workoutTypes.add({
    name: 'Glutes/Hammies', category: 'weights', customMetrics: [], createdAt: new Date(),
  } as WorkoutType);
  const pullId = await db.workoutTypes.add({
    name: 'Pull', category: 'weights', customMetrics: [], createdAt: new Date(),
  } as WorkoutType);

  // ─── Add custom exercises ─────────────────────────────────
  const customExercises: Omit<Exercise, 'id'>[] = [
    { name: 'Seated Leg Press', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'Heel Elevated SM Squat', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'Reverse Lunges', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'Sumo Squat', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'SM Reverse Lunges', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'Heel Elevated Goblet Squat', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'Walking Lunges', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'Goblet Squat', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'Single Leg Extension', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'Cable Fly', muscleGroup: 'Chest', category: 'weights', isCustom: true },
    { name: 'Cable Pressdown', muscleGroup: 'Arms', category: 'weights', isCustom: true },
    { name: 'Bar Tricep Pressdown', muscleGroup: 'Arms', category: 'weights', isCustom: true },
    { name: 'Rope Tricep Pressdown', muscleGroup: 'Arms', category: 'weights', isCustom: true },
    { name: 'Machine Lateral Raise', muscleGroup: 'Shoulders', category: 'weights', isCustom: true },
    { name: 'Machine Shoulder Fly', muscleGroup: 'Shoulders', category: 'weights', isCustom: true },
    { name: 'DB Lateral Raise', muscleGroup: 'Shoulders', category: 'weights', isCustom: true },
    { name: 'Machine Incline Press', muscleGroup: 'Chest', category: 'weights', isCustom: true },
    { name: 'Weighted Dips', muscleGroup: 'Chest', category: 'weights', isCustom: true },
    { name: 'SM Hip Thrust', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'Hip Thrust Machine', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'RDL', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'Single Leg RDL', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'Kickbacks', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'Adductions', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'Seated Leg Curl', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'Single Leg Curl', muscleGroup: 'Legs', category: 'weights', isCustom: true },
    { name: 'Machine Row', muscleGroup: 'Back', category: 'weights', isCustom: true },
    { name: 'White Stallion', muscleGroup: 'Back', category: 'weights', isCustom: true },
    { name: 'EZ Bar Curl', muscleGroup: 'Arms', category: 'weights', isCustom: true },
    { name: 'Cable Lat Pulldown', muscleGroup: 'Back', category: 'weights', isCustom: true },
    { name: 'Cable Hammer Curl', muscleGroup: 'Arms', category: 'weights', isCustom: true },
    { name: 'Cable Crunch', muscleGroup: 'Core', category: 'weights', isCustom: true },
    { name: 'Hanging Leg Raise', muscleGroup: 'Core', category: 'weights', isCustom: true },
    { name: 'Hanging Side Leg Raise', muscleGroup: 'Core', category: 'weights', isCustom: true },
    { name: 'Machine MTS Curl', muscleGroup: 'Arms', category: 'weights', isCustom: true },
    { name: 'DB Curl', muscleGroup: 'Arms', category: 'weights', isCustom: true },
    { name: 'Machine Pulldown', muscleGroup: 'Back', category: 'weights', isCustom: true },
    { name: 'Cable Row', muscleGroup: 'Back', category: 'weights', isCustom: true },
    { name: 'Abductions', muscleGroup: 'Legs', category: 'weights', isCustom: true },
  ];

  for (const ce of customExercises) {
    const existing = await db.exercises.where('name').equals(ce.name).first();
    if (!existing) {
      await db.exercises.add(ce as Exercise);
    }
  }

  // ─── Workout sessions (oldest → newest) ───────────────────
  // Dates spaced ~2 days apart, going back ~54 days from today

  const workouts: Omit<Workout, 'id'>[] = [

    // ── Session 1: Quads (54 days ago) ──
    workout(quadsId, 'Quads', 54, [
      ex('Seated Leg Press', sets(3, 10, 290)),
      ex('Heel Elevated SM Squat', sets(3, 8, 140)), // SM: (45+25)*2
      ex('Reverse Lunges', sets(3, 10, 70)),
      ex('Sumo Squat', sets(3, 20, 70)),
      ex('Leg Extension', sets(3, 8, 70)),
    ], 55),

    // ── Session 2: Push (52 days ago) ──
    workout(pushId, 'Push', 52, [
      ex('Bench Press', varSets([6, 205], [6, 205], [7, 185])), // 45+35, 45+25
      ex('Cable Fly', sets(3, 9, 34)),
      ex('Cable Pressdown', varSets([9, 65], [9, 65], [8, 65])),
      ex('Machine Lateral Raise', sets(3, 10, 95)),
      ex('Machine Incline Press', sets(3, 12, 140)), // (45+25)*2
      ex('Weighted Dips', sets(3, 12, 25)),
    ], 60),

    // ── Session 3: Glutes/Hammies (50 days ago) ──
    workout(glutesId, 'Glutes/Hammies', 50, [
      ex('SM Hip Thrust', sets(3, 8, 225)), // 5 plates
      ex('RDL', sets(3, 8, 205)), // 45+35 barbell
      ex('Kickbacks', sets(2, 20, 17.5)),
      ex('Single Leg RDL', sets(2, 12, 0), 'weight unknown'),
      ex('Leg Curl', sets(3, 8, 90)),
      ex('Adductions', sets(3, 20, 200)),
    ], 50),

    // ── Session 4: Pull/Abs (48 days ago) ──
    workout(pullId, 'Pull', 48, [
      ex('Pull-ups', sets(3, 6, 35)),
      ex('Machine Row', sets(3, 8, 90)), // 2 plates
      ex('EZ Bar Curl', sets(3, 8, 65)),
      ex('Cable Lat Pulldown', varSets([8, 77.5], [8, 77.5], [6, 77.5])),
      ex('Cable Hammer Curl', sets(3, 8, 42.5)),
      ex('Hanging Leg Raise', bwSets(3, 8)),
      ex('Cable Crunch', sets(3, 8, 70)),
    ], 55),

    // ── Session 5: Quads (46 days ago) ──
    workout(quadsId, 'Quads', 46, [
      ex('Squat', sets(3, 6, 225)),
      ex('Seated Leg Press', sets(3, 10, 290)),
      ex('Goblet Squat', sets(3, 10, 90)),
      ex('Walking Lunges', sets(3, 10, 80)),
      ex('Leg Extension', sets(2, 9, 70)),
    ], 55),

    // ── Session 6: Push (44 days ago) ──
    workout(pushId, 'Push', 44, [
      ex('Bench Press', sets(4, 6, 205)), // 4x6 @ 45+35
      ex('Cable Fly', sets(3, 8, 35)),
      ex('Cable Pressdown', sets(3, 8, 64)),
      ex('DB Lateral Raise', sets(3, 9, 30)),
      ex('Machine Incline Press', varSets([8, 180], [7, 180], [6, 180])), // 2x45 per side
      ex('Weighted Dips', sets(3, 12, 35)),
    ], 55),

    // ── Session 7: Glutes/Hammies (42 days ago) ──
    workout(glutesId, 'Glutes/Hammies', 42, [
      ex('SM Hip Thrust', sets(3, 10, 225), 'MEH'),
      ex('RDL', sets(3, 8, 225)), // 2x45 barbell
      ex('Kickbacks', sets(3, 10, 32.5)),
    ], 40),

    // ── Session 8: Pull (40 days ago) ──
    workout(pullId, 'Pull', 40, [
      ex('Pull-ups', sets(3, 7, 35)),
      ex('White Stallion', sets(3, 8, 95)), // 2p+5
      ex('EZ Bar Curl', sets(3, 8, 65)),
      ex('Cable Lat Pulldown', sets(3, 8, 77.5)),
      ex('Cable Hammer Curl', sets(3, 8, 44)),
      ex('Cable Crunch', sets(3, 8, 82.5)),
      ex('Hanging Leg Raise', bwSets(3, 8)),
    ], 55),

    // ── Session 9: Quads (38 days ago) ──
    workout(quadsId, 'Quads', 38, [
      ex('Leg Press', sets(3, 7, 270)), // 6x45
      ex('Heel Elevated SM Squat', sets(3, 6, 150)), // (45+25+5)*2
      ex('Bulgarian Split Squat', sets(2, 6, 50)),
      ex('Heel Elevated Goblet Squat', sets(2, 10, 90)),
      ex('Leg Extension', sets(3, 8, 130)),
    ], 50),

    // ── Session 10: Push (36 days ago) ──
    workout(pushId, 'Push', 36, [
      ex('Bench Press', varSets([8, 185], [7, 205], [7, 205], [5, 205])),
      ex('Cable Fly', sets(3, 8, 37.5)),
      ex('Cable Pressdown', varSets([8, 67.5], [6, 67.5], [5, 67.5])),
      ex('Machine Shoulder Fly', sets(3, 8, 105)),
      ex('Machine Incline Press', sets(3, 9, 140)), // 45+25 per side
      ex('Weighted Dips', sets(3, 8, 45)),
    ], 60),

    // ── Session 11: Glutes/Hammies (34 days ago) ──
    workout(glutesId, 'Glutes/Hammies', 34, [
      ex('SM Hip Thrust', sets(3, 8, 235)), // 5x45+10
      ex('RDL', sets(3, 8, 235)), // 2x45+5 barbell
      ex('Walking Lunges', sets(3, 10, 80)),
      ex('Adductions', sets(3, 12, 200)),
      ex('Single Leg Curl', sets(3, 8, 70)),
    ], 50),

    // ── Session 12: Pull (32 days ago) ──
    workout(pullId, 'Pull', 32, [
      ex('Pull-ups', varSets([8, 35], [8, 35], [7, 35])),
      ex('White Stallion', sets(3, 6, 100)), // 2p+10
      ex('Barbell Curl', sets(3, 8, 70)),
      ex('Cable Lat Pulldown', sets(3, 8, 77.5)),
      ex('Cable Hammer Curl', sets(3, 8, 47.5)),
      ex('Machine MTS Curl', sets(2, 6, 30)),
      ex('Cable Crunch', sets(3, 8, 87.5)),
      ex('Hanging Side Leg Raise', bwSets(3, 8)),
    ], 60),

    // ── Session 13: Push (30 days ago) ──
    workout(pushId, 'Push', 30, [
      ex('Bench Press', varSets([8, 185], [7, 205], [7, 205], [5, 205])),
      ex('Cable Fly', sets(3, 8, 37.5)),
      ex('Rope Tricep Pressdown', varSets([8, 67.5], [5, 67.5], [7, 67.5])),
      ex('Machine Shoulder Fly', sets(3, 8, 105)),
      ex('Machine Incline Press', varSets([8, 140], [8, 160], [8, 160])), // 1x 45+25, 2x 45+35
      ex('Weighted Dips', sets(3, 8, 45)),
    ], 55, 'Dips reps not tracked'),

    // ── Session 14: Glutes/Hammies (28 days ago) ──
    workout(glutesId, 'Glutes/Hammies', 28, [
      ex('SM Hip Thrust', sets(3, 8, 225)), // 5p
      ex('RDL', sets(3, 6, 245)), // 2p+10 barbell
      ex('Walking Lunges', sets(3, 10, 80)),
      ex('Heel Elevated Goblet Squat', sets(3, 10, 90)),
      ex('Abductions', varSets([8, 150], [8, 150], [8, 140])),
    ], 50),

    // ── Session 15: Quads (26 days ago) ──
    workout(quadsId, 'Quads', 26, [
      ex('Leg Press', sets(3, 6, 270)), // 6x45
      ex('Heel Elevated SM Squat', sets(3, 6, 150)), // 45+25+5
      ex('Reverse Lunges', sets(3, 6, 60)),
      ex('Single Leg Extension', sets(3, 8, 70)),
    ], 45),

    // ── Session 16: Push (24 days ago) ──
    workout(pushId, 'Push', 24, [
      ex('Bench Press', varSets([8, 185], [7, 205], [6, 205], [5, 205])),
      ex('Cable Fly', varSets([8, 37.5], [6, 37.5], [6, 37.5])),
      ex('Bar Tricep Pressdown', varSets([8, 67.5], [8, 67.5], [7, 67.5])),
      ex('Machine Shoulder Fly', sets(3, 8, 110)),
      ex('Machine Incline Press', varSets([6, 160], [8, 160])),
      ex('Weighted Dips', sets(3, 10, 45)),
    ], 55),

    // ── Session 17: Glutes/Hammies (22 days ago) ──
    workout(glutesId, 'Glutes/Hammies', 22, [
      ex('SM Hip Thrust', sets(3, 8, 235)), // 5x45+10
      ex('RDL', sets(3, 8, 235)), // 2x45+5
      ex('Walking Lunges', sets(3, 10, 85)),
      ex('Adductions', varSets([10, 150], [8, 150], [8, 150])),
      ex('Seated Leg Curl', varSets([10, 100], [8, 110], [8, 110])),
    ], 50),

    // ── Session 18: Pull (20 days ago) ──
    workout(pullId, 'Pull', 20, [
      ex('Pull-ups', sets(6, 3, 45)),
      ex('White Stallion', sets(3, 6, 100)), // 2p+10
      ex('Barbell Curl', sets(3, 8, 70)),
      ex('Cable Lat Pulldown', sets(3, 8, 77.5)),
      ex('Cable Hammer Curl', sets(3, 8, 47.5)),
      ex('Machine MTS Curl', sets(2, 8, 30)),
      ex('Cable Crunch', sets(3, 8, 87.5)),
      ex('Hanging Side Leg Raise', bwSets(3, 8)),
    ], 55),

    // ── Session 19: Quads (18 days ago) ──
    workout(quadsId, 'Quads', 18, [
      ex('Leg Press', varSets([5, 270], [6, 270])), // 6x45
      ex('Heel Elevated SM Squat', sets(3, 8, 150)),
      ex('SM Reverse Lunges', sets(3, 6, 45)),
      ex('Heel Elevated Goblet Squat', sets(2, 10, 90)),
      ex('Single Leg Extension', varSets([8, 70], [10, 70], [8, 70])),
    ], 50),

    // ── Session 20: Push (16 days ago) ──
    workout(pushId, 'Push', 16, [
      ex('Bench Press', varSets([8, 185], [6, 205], [6, 205], [6, 205])),
      ex('Cable Fly', varSets([8, 37.5], [7, 37.5], [6, 37.5])),
      ex('Bar Tricep Pressdown', varSets([8, 67.5], [8, 67.5], [7, 67.5])),
      ex('Machine Shoulder Fly', sets(3, 8, 110)),
      ex('Machine Incline Press', sets(3, 8, 160)), // 45+35
      ex('Weighted Dips', sets(3, 10, 45)),
    ], 55),

    // ── Session 21: Glutes/Hammies (14 days ago) ──
    workout(glutesId, 'Glutes/Hammies', 14, [
      ex('SM Hip Thrust', sets(3, 8, 235)),
      ex('RDL', sets(3, 8, 235)),
      ex('Walking Lunges', sets(3, 10, 85)),
      ex('Adductions', varSets([10, 150], [8, 150], [8, 150])),
      ex('Seated Leg Curl', varSets([10, 100], [8, 110], [8, 110])),
    ], 50),

    // ── Session 22: Pull (12 days ago) ──
    workout(pullId, 'Pull', 12, [
      ex('Pull-ups', sets(6, 3, 45)),
      ex('White Stallion', sets(3, 6, 100)),
      ex('Barbell Curl', sets(3, 8, 70), 'go up'),
      ex('Machine Pulldown', varSets([8, 150], [8, 165])),
      ex('Cable Hammer Curl', sets(3, 8, 50)),
      ex('Machine MTS Curl', sets(2, 8, 30)),
      ex('Cable Crunch', varSets([10, 87.5], [8, 87.5])),
      ex('Hanging Side Leg Raise', bwSets(3, 8)),
    ], 55),

    // ── Session 23: Quads (10 days ago) ──
    workout(quadsId, 'Quads', 10, [
      ex('Leg Press', sets(3, 6, 270)),
      ex('Heel Elevated SM Squat', sets(3, 8, 150)),
      ex('SM Reverse Lunges', sets(3, 6, 45), 'face wall, BSS 2x6 50s next'),
      ex('Heel Elevated Goblet Squat', sets(2, 10, 95)),
      ex('Single Leg Extension', varSets([8, 70], [10, 70], [8, 70])),
    ], 50),

    // ── Session 24: Push (8 days ago) ──
    workout(pushId, 'Push', 8, [
      ex('Bench Press', varSets([8, 185], [6, 215], [6, 215], [6, 215])), // 45+40
      ex('Cable Fly', sets(3, 8, 37.5)),
      ex('Bar Tricep Pressdown', varSets([8, 70], [8, 70], [6, 70])),
      ex('Machine Shoulder Fly', sets(3, 8, 110)),
      ex('Machine Incline Press', sets(3, 8, 170)), // 45+40
      ex('Weighted Dips', sets(3, 10, 45)),
    ], 55),

    // ── Session 25: Glutes/Hammies (6 days ago) ──
    workout(glutesId, 'Glutes/Hammies', 6, [
      ex('Hip Thrust Machine', sets(3, 8, 235)),
      ex('Single Leg Curl', sets(3, 10, 65)),
      ex('Single Leg RDL', sets(3, 10, 80)),
      ex('Kickbacks', sets(3, 12, 22.5)),
      ex('Adductions', sets(2, 10, 200)),
    ], 45),

    // ── Session 26: Pull (4 days ago) ──
    workout(pullId, 'Pull', 4, [
      ex('Machine Pulldown', sets(6, 3, 180)),
      ex('Cable Row', sets(3, 6, 160)),
      ex('DB Curl', sets(3, 8, 35), 'go up'),
      ex('Cable Lat Pulldown', sets(3, 8, 77.5)),
      ex('Cable Hammer Curl', sets(3, 8, 50)),
      ex('Machine MTS Curl', sets(2, 8, 30)),
      ex('Cable Crunch', varSets([10, 87.5], [8, 87.5])),
      ex('Hanging Side Leg Raise', bwSets(3, 8)),
    ], 55),

    // ── Session 27: Quads (2 days ago) ──
    workout(quadsId, 'Quads', 2, [
      ex('Leg Press', sets(3, 7, 315), 'go up'), // 7x45
      ex('Heel Elevated SM Squat', sets(3, 8, 160)), // 45+35
      ex('SM Reverse Lunges', sets(3, 6, 45), 'face wall, BSS 2x6 50s next'),
      ex('Single Leg Extension', sets(3, 10, 70)),
    ], 45),
  ];

  // ─── Insert workouts ──────────────────────────────────────
  await db.workouts.clear();
  await db.workouts.bulkAdd(workouts as Workout[]);

  return workouts.length;
}
