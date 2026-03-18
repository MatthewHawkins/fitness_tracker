import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import PageWrapper from '../components/layout/PageWrapper';
import PlateCalculator from '../components/workout/PlateCalculator';
import { getWorkoutById, updateWorkout } from '../services/db/workoutStore';
import { useRestTimer } from '../hooks/useTimer';
import type { Workout, WorkoutSet } from '../types';

type WeightInputMode = 'number' | 'plates';

function getRestDefault(): number {
  try {
    const saved = localStorage.getItem('fittrack_preferences');
    if (saved) return JSON.parse(saved).restTimerDefault || 90;
  } catch { /* ignore */ }
  return 90;
}

function getWeightUnit(): 'lbs' | 'kg' {
  try {
    const saved = localStorage.getItem('fittrack_preferences');
    if (saved) return JSON.parse(saved).weightUnit || 'lbs';
  } catch { /* ignore */ }
  return 'lbs';
}

export default function ActiveWorkout() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const workoutId = Number(searchParams.get('id'));

  const [workout, setWorkout] = useState<Workout | null>(null);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [weightMode, setWeightMode] = useState<WeightInputMode>('number');
  const [plateEditSet, setPlateEditSet] = useState<number | null>(null);
  const restTimer = useRestTimer();
  const restDefault = getRestDefault();
  const weightUnit = getWeightUnit();

  useEffect(() => {
    if (!workoutId) {
      navigate('/');
      return;
    }
    getWorkoutById(workoutId).then(w => {
      if (w) setWorkout(w);
      else navigate('/');
    });
  }, [workoutId, navigate]);

  // Workout timer
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedSeconds(s => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const saveProgress = useCallback(async (updated: Workout) => {
    setWorkout(updated);
    await updateWorkout(workoutId, {
      exercises: updated.exercises,
    });
  }, [workoutId]);

  const updateSet = (exerciseIdx: number, setIdx: number, changes: Partial<WorkoutSet>) => {
    if (!workout) return;
    const updated = { ...workout };
    const exercises = [...updated.exercises];
    const exercise = { ...exercises[exerciseIdx] };
    const sets = [...exercise.sets];
    sets[setIdx] = { ...sets[setIdx], ...changes };
    exercise.sets = sets;
    exercises[exerciseIdx] = exercise;
    updated.exercises = exercises;
    saveProgress(updated);
  };

  const toggleSetComplete = (exerciseIdx: number, setIdx: number) => {
    if (!workout) return;
    const set = workout.exercises[exerciseIdx].sets[setIdx];
    updateSet(exerciseIdx, setIdx, { completed: !set.completed });
    // Auto-start rest timer when completing a set
    if (!set.completed) {
      restTimer.start(restDefault);
    }
  };

  const addSet = (exerciseIdx: number) => {
    if (!workout) return;
    const updated = { ...workout };
    const exercises = [...updated.exercises];
    const exercise = { ...exercises[exerciseIdx] };
    const sets = [...exercise.sets];
    const lastSet = sets[sets.length - 1];
    sets.push({
      setNumber: sets.length + 1,
      reps: lastSet?.reps,
      weight: lastSet?.weight,
      duration: lastSet?.duration,
      distance: lastSet?.distance,
      completed: false,
    });
    exercise.sets = sets;
    exercises[exerciseIdx] = exercise;
    updated.exercises = exercises;
    saveProgress(updated);
  };

  const removeSet = (exerciseIdx: number, setIdx: number) => {
    if (!workout) return;
    const updated = { ...workout };
    const exercises = [...updated.exercises];
    const exercise = { ...exercises[exerciseIdx] };
    const sets = exercise.sets.filter((_, i) => i !== setIdx).map((s, i) => ({
      ...s,
      setNumber: i + 1,
    }));
    exercise.sets = sets;
    exercises[exerciseIdx] = exercise;
    updated.exercises = exercises;
    saveProgress(updated);
  };

  const handleFinish = async () => {
    if (!workout) return;
    const endTime = new Date();
    const duration = Math.round((endTime.getTime() - new Date(workout.startTime).getTime()) / 60000);
    await updateWorkout(workoutId, {
      endTime,
      duration,
      isCompleted: true,
    });
    navigate(`/complete?id=${workoutId}`);
  };

  if (!workout) {
    return (
      <PageWrapper>
        <p className="text-gray-400 text-center">Loading workout...</p>
      </PageWrapper>
    );
  }

  const currentExercise = workout.exercises[currentExerciseIndex];
  const allSetsCompleted = workout.exercises.every(ex =>
    ex.sets.every(s => s.completed)
  );

  return (
    <PageWrapper className="pb-32">
      {/* Timer bar */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="font-semibold text-gray-800">{workout.workoutTypeName}</h2>
        <span className="text-lg font-mono text-primary-600">{formatTime(elapsedSeconds)}</span>
      </div>

      {/* Rest timer */}
      {(restTimer.isRunning || restTimer.secondsLeft > 0) && (
        <div className="bg-primary-50 border border-primary-200 rounded-xl p-3 mb-4">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium text-primary-700">Rest Timer</span>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-mono font-bold text-primary-600">
                {formatTime(restTimer.secondsLeft)}
              </span>
              <button
                onClick={() => restTimer.isRunning ? restTimer.stop() : restTimer.start(restTimer.secondsLeft)}
                className="text-xs bg-primary-200 text-primary-700 px-2 py-1 rounded-md"
              >
                {restTimer.isRunning ? 'Pause' : 'Resume'}
              </button>
              <button
                onClick={restTimer.reset}
                className="text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded-md"
              >
                Skip
              </button>
            </div>
          </div>
          {/* Progress bar */}
          <div className="mt-2 h-1.5 bg-primary-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary-500 transition-all duration-1000 ease-linear rounded-full"
              style={{ width: `${(restTimer.secondsLeft / restDefault) * 100}%` }}
            />
          </div>
        </div>
      )}

      {/* Quick rest timer buttons (when not running) */}
      {!restTimer.isRunning && restTimer.secondsLeft === 0 && (
        <div className="flex gap-2 mb-4">
          {[30, 60, 90, 120, 180].map(sec => (
            <button
              key={sec}
              onClick={() => restTimer.start(sec)}
              className="flex-1 text-xs bg-gray-100 text-gray-600 py-1.5 rounded-lg hover:bg-primary-50 hover:text-primary-600 transition-colors"
            >
              {sec < 60 ? `${sec}s` : `${sec / 60}m`}
            </button>
          ))}
        </div>
      )}

      {/* Exercise tabs */}
      <div className="flex gap-2 overflow-x-auto pb-3 mb-4 -mx-4 px-4">
        {workout.exercises.map((ex, idx) => {
          const allDone = ex.sets.every(s => s.completed);
          return (
            <button
              key={idx}
              onClick={() => setCurrentExerciseIndex(idx)}
              className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                idx === currentExerciseIndex
                  ? 'bg-primary-600 text-white'
                  : allDone
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              {ex.exerciseName}
            </button>
          );
        })}
      </div>

      {/* Current exercise */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center">
          <h3 className="font-semibold text-gray-900">{currentExercise.exerciseName}</h3>
          <div className="flex bg-gray-100 rounded-md p-0.5">
            <button
              onClick={() => { setWeightMode('number'); setPlateEditSet(null); }}
              className={`px-2 py-1 text-xs rounded transition-colors ${
                weightMode === 'number' ? 'bg-white text-primary-600 shadow-sm font-medium' : 'text-gray-500'
              }`}
            >
              {weightUnit}
            </button>
            <button
              onClick={() => setWeightMode('plates')}
              className={`px-2 py-1 text-xs rounded transition-colors ${
                weightMode === 'plates' ? 'bg-white text-primary-600 shadow-sm font-medium' : 'text-gray-500'
              }`}
            >
              Plates
            </button>
          </div>
        </div>

        {/* Sets */}
        <div className="divide-y divide-gray-50">
          <div className="grid grid-cols-[40px_1fr_1fr_44px] gap-2 px-4 py-2 text-xs text-gray-400 font-medium">
            <span>Set</span>
            <span>Weight</span>
            <span>Reps</span>
            <span></span>
          </div>

          {currentExercise.sets.map((set, setIdx) => (
            <div key={setIdx}>
              <SetRow
                set={set}
                exerciseIdx={currentExerciseIndex}
                setIdx={setIdx}
                onUpdate={updateSet}
                onToggle={toggleSetComplete}
                onRemove={removeSet}
                canRemove={currentExercise.sets.length > 1}
                weightMode={weightMode}
                onPlateClick={() => setPlateEditSet(plateEditSet === setIdx ? null : setIdx)}
                weightUnit={weightUnit}
              />
              {weightMode === 'plates' && plateEditSet === setIdx && (
                <div className="px-4 py-3 bg-gray-50 border-t border-gray-100">
                  <PlateCalculator
                    weight={set.weight}
                    onChange={(w) => updateSet(currentExerciseIndex, setIdx, { weight: w })}
                    unit={weightUnit}
                  />
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-gray-100">
          <button
            onClick={() => addSet(currentExerciseIndex)}
            className="w-full text-sm text-primary-600 font-medium py-2 hover:bg-primary-50 rounded-lg transition-colors"
          >
            + Add Set
          </button>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex gap-3 mt-6">
        {currentExerciseIndex > 0 && (
          <button
            onClick={() => setCurrentExerciseIndex(i => i - 1)}
            className="flex-1 bg-gray-100 text-gray-700 font-medium py-3 rounded-xl"
          >
            Previous
          </button>
        )}
        {currentExerciseIndex < workout.exercises.length - 1 ? (
          <button
            onClick={() => setCurrentExerciseIndex(i => i + 1)}
            className="flex-1 bg-primary-600 text-white font-medium py-3 rounded-xl"
          >
            Next Exercise
          </button>
        ) : (
          <button
            onClick={handleFinish}
            className={`flex-1 font-medium py-3 rounded-xl ${
              allSetsCompleted
                ? 'bg-green-600 text-white'
                : 'bg-orange-500 text-white'
            }`}
          >
            {allSetsCompleted ? 'Finish Workout' : 'Finish Early'}
          </button>
        )}
      </div>
    </PageWrapper>
  );
}

// ─── SetRow Component ─────────────────────────────────────────

interface SetRowProps {
  set: WorkoutSet;
  exerciseIdx: number;
  setIdx: number;
  onUpdate: (exerciseIdx: number, setIdx: number, changes: Partial<WorkoutSet>) => void;
  onToggle: (exerciseIdx: number, setIdx: number) => void;
  onRemove: (exerciseIdx: number, setIdx: number) => void;
  canRemove: boolean;
  weightMode: WeightInputMode;
  onPlateClick: () => void;
  weightUnit: 'lbs' | 'kg';
}

function SetRow({ set, exerciseIdx, setIdx, onUpdate, onToggle, onRemove, canRemove, weightMode, onPlateClick, weightUnit }: SetRowProps) {
  return (
    <div className={`grid grid-cols-[40px_1fr_1fr_44px] gap-2 px-4 py-2.5 items-center ${
      set.completed ? 'bg-green-50' : ''
    }`}>
      <span className="text-sm font-medium text-gray-500">{set.setNumber}</span>
      {weightMode === 'number' ? (
        <input
          type="number"
          value={set.weight ?? ''}
          onChange={(e) => onUpdate(exerciseIdx, setIdx, {
            weight: e.target.value ? Number(e.target.value) : undefined,
          })}
          placeholder="—"
          className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm text-center"
        />
      ) : (
        <button
          onClick={onPlateClick}
          className="w-full border border-primary-200 bg-primary-50 rounded-lg px-2 py-1.5 text-sm text-center text-primary-700 font-medium hover:bg-primary-100 transition-colors"
        >
          {set.weight ? `${set.weight} ${weightUnit}` : 'Tap to set'}
        </button>
      )}
      <input
        type="number"
        value={set.reps ?? ''}
        onChange={(e) => onUpdate(exerciseIdx, setIdx, {
          reps: e.target.value ? Number(e.target.value) : undefined,
        })}
        placeholder="—"
        className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm text-center"
      />
      <div className="flex gap-1">
        <button
          onClick={() => onToggle(exerciseIdx, setIdx)}
          className={`w-8 h-8 rounded-lg text-sm flex items-center justify-center transition-colors ${
            set.completed
              ? 'bg-green-500 text-white'
              : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
          }`}
        >
          ✓
        </button>
        {canRemove && (
          <button
            onClick={() => onRemove(exerciseIdx, setIdx)}
            className="w-8 h-8 rounded-lg text-sm flex items-center justify-center bg-gray-100 text-gray-400 hover:bg-red-100 hover:text-red-500 transition-colors"
          >
            ×
          </button>
        )}
      </div>
    </div>
  );
}
