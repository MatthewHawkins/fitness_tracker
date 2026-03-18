import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import PageWrapper from '../components/layout/PageWrapper';
import { db } from '../services/db/database';
import { addWorkoutType, saveWorkout } from '../services/db/workoutStore';
import { addExercise } from '../services/db/exerciseStore';
import { useAI } from '../hooks/useAI';
import type { WorkoutType, WorkoutCategory, WorkoutExercise, WorkoutSet, Exercise, GeneratedWorkout } from '../types';

type Step = 'select-type' | 'choose-method' | 'review-ai' | 'pick-exercises';

export default function StartWorkout() {
  const navigate = useNavigate();
  const { generateWorkout, loading: aiLoading, error: aiError, clearError, isConfigured } = useAI();

  const [step, setStep] = useState<Step>('select-type');
  const [selectedType, setSelectedType] = useState<WorkoutType | null>(null);
  const [selectedExercises, setSelectedExercises] = useState<WorkoutExercise[]>([]);
  const [showNewType, setShowNewType] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [newTypeCategory, setNewTypeCategory] = useState<WorkoutCategory>('weights');
  const [exerciseFilter, setExerciseFilter] = useState('');

  // Custom exercise state
  const [addingToGroup, setAddingToGroup] = useState<string | null>(null);
  const [newExerciseName, setNewExerciseName] = useState('');
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');

  // AI state
  const [generatedWorkout, setGeneratedWorkout] = useState<GeneratedWorkout | null>(null);
  const [aiNotes, setAiNotes] = useState('');

  const workoutTypes = useLiveQuery(() => db.workoutTypes.orderBy('name').toArray());
  const exercises = useLiveQuery(() => db.exercises.orderBy('name').toArray());

  const handleSelectType = (type: WorkoutType) => {
    setSelectedType(type);
    clearError();
    setStep(isConfigured() ? 'choose-method' : 'pick-exercises');
  };

  const handleCreateType = async () => {
    if (!newTypeName.trim()) return;
    const id = await addWorkoutType({
      name: newTypeName.trim(),
      category: newTypeCategory,
      customMetrics: [],
      createdAt: new Date(),
    });
    const newType = await db.workoutTypes.get(id);
    if (newType) handleSelectType(newType);
    setShowNewType(false);
    setNewTypeName('');
  };

  const handleDeleteType = async (e: React.MouseEvent, typeId: number) => {
    e.stopPropagation();
    await db.workoutTypes.delete(typeId);
  };

  // ─── AI Generation ────────────────────────────────────────

  const handleGenerateWorkout = async () => {
    if (!selectedType) return;
    const result = await generateWorkout(selectedType, aiNotes);
    if (result) {
      setGeneratedWorkout(result);
      // Convert generated exercises to WorkoutExercise format for editing
      const converted: WorkoutExercise[] = result.exercises.map(genEx => ({
        exerciseId: genEx.exerciseId || 0,
        exerciseName: genEx.exerciseName,
        sets: genEx.sets.map(s => ({
          setNumber: s.setNumber,
          reps: s.targetReps,
          weight: s.targetWeight,
          duration: s.targetDuration,
          distance: s.targetDistance,
          completed: false,
        })),
        notes: genEx.notes,
      }));
      setSelectedExercises(converted);
      setStep('review-ai');
    }
  };

  const handleAcceptAI = async () => {
    if (!selectedType || selectedExercises.length === 0) return;
    const workoutId = await saveWorkout({
      workoutTypeId: selectedType.id!,
      workoutTypeName: selectedType.name,
      date: new Date(),
      startTime: new Date(),
      exercises: selectedExercises,
      isCompleted: false,
    });
    navigate(`/active?id=${workoutId}`);
  };

  // ─── Manual Exercise Picking ──────────────────────────────

  const toggleExercise = (exercise: Exercise) => {
    const exists = selectedExercises.find(e => e.exerciseId === exercise.id);
    if (exists) {
      setSelectedExercises(prev => prev.filter(e => e.exerciseId !== exercise.id));
    } else {
      setSelectedExercises(prev => [
        ...prev,
        {
          exerciseId: exercise.id!,
          exerciseName: exercise.name,
          sets: [{ setNumber: 1, completed: false }],
        },
      ]);
    }
  };

  const handleAddExercise = async (muscleGroup: string) => {
    if (!newExerciseName.trim()) return;
    const id = await addExercise({
      name: newExerciseName.trim(),
      muscleGroup,
      category: selectedType?.category || 'weights',
      isCustom: true,
    });
    setSelectedExercises(prev => [
      ...prev,
      {
        exerciseId: id,
        exerciseName: newExerciseName.trim(),
        sets: [{ setNumber: 1, completed: false }],
      },
    ]);
    setNewExerciseName('');
    setAddingToGroup(null);
  };

  const handleAddGroup = async () => {
    if (!newGroupName.trim()) return;
    const id = await addExercise({
      name: newGroupName.trim() + ' (General)',
      muscleGroup: newGroupName.trim(),
      category: selectedType?.category || 'weights',
      isCustom: true,
    });
    setSelectedExercises(prev => [
      ...prev,
      {
        exerciseId: id,
        exerciseName: newGroupName.trim() + ' (General)',
        sets: [{ setNumber: 1, completed: false }],
      },
    ]);
    setNewGroupName('');
    setShowNewGroup(false);
  };

  const handleStartWorkout = async () => {
    if (!selectedType || selectedExercises.length === 0) return;
    const workoutId = await saveWorkout({
      workoutTypeId: selectedType.id!,
      workoutTypeName: selectedType.name,
      date: new Date(),
      startTime: new Date(),
      exercises: selectedExercises.map(e => ({
        ...e,
        sets: e.sets.length > 0 && e.sets[0].reps
          ? e.sets // AI-generated sets already have reps/weight
          : [
              { setNumber: 1, completed: false },
              { setNumber: 2, completed: false },
              { setNumber: 3, completed: false },
            ],
      })),
      isCompleted: false,
    });
    navigate(`/active?id=${workoutId}`);
  };

  // ─── Helpers ──────────────────────────────────────────────

  const filteredExercises = exercises?.filter(e => {
    if (!exerciseFilter) return true;
    const q = exerciseFilter.toLowerCase();
    return e.name.toLowerCase().includes(q) || e.muscleGroup.toLowerCase().includes(q);
  });

  const groupedExercises = filteredExercises?.reduce<Record<string, Exercise[]>>((acc, ex) => {
    if (!acc[ex.muscleGroup]) acc[ex.muscleGroup] = [];
    acc[ex.muscleGroup].push(ex);
    return acc;
  }, {});

  const scoreGroupRelevance = (group: string): number => {
    if (!selectedType) return 0;
    const typeName = selectedType.name.toLowerCase();
    const groupLower = group.toLowerCase();
    if (typeName.includes(groupLower)) return 100;
    if (groupLower.includes(typeName)) return 90;
    const associations: Record<string, string[]> = {
      'chest':     ['push', 'upper body push', 'bench', 'chest'],
      'shoulders': ['push', 'upper body push', 'shoulder', 'ohp', 'press'],
      'back':      ['pull', 'upper body pull', 'back', 'row'],
      'arms':      ['push', 'pull', 'upper body push', 'upper body pull', 'arm', 'bicep', 'tricep'],
      'legs':      ['leg', 'lower', 'squat', 'glute', 'hamm', 'quad'],
      'core':      ['core', 'ab', 'full body'],
      'cardio':    ['cardio', 'run', 'endurance', 'hiit', 'conditioning'],
    };
    const keywords = associations[groupLower] || [];
    for (const keyword of keywords) {
      if (typeName.includes(keyword)) return 50;
    }
    const typeWords = typeName.split(/[\s\/\-_,]+/);
    const groupWords = groupLower.split(/[\s\/\-_,]+/);
    for (const tw of typeWords) {
      for (const gw of groupWords) {
        if (tw.length >= 3 && gw.length >= 3) {
          if (tw.startsWith(gw.slice(0, 3)) || gw.startsWith(tw.slice(0, 3))) return 30;
        }
      }
    }
    return 0;
  };

  const updateGeneratedSet = (exIdx: number, setIdx: number, changes: Partial<WorkoutSet>) => {
    setSelectedExercises(prev => {
      const updated = [...prev];
      const exercise = { ...updated[exIdx] };
      const sets = [...exercise.sets];
      sets[setIdx] = { ...sets[setIdx], ...changes };
      exercise.sets = sets;
      updated[exIdx] = exercise;
      return updated;
    });
  };

  const removeGeneratedExercise = (exIdx: number) => {
    setSelectedExercises(prev => prev.filter((_, i) => i !== exIdx));
  };

  // ─── Step 1: Select workout type ──────────────────────────

  if (step === 'select-type') {
    return (
      <PageWrapper>
        <div className="space-y-4">
          <p className="text-gray-600">What type of workout are you doing today?</p>

          <div className="space-y-2">
            {workoutTypes?.map((type) => (
              <button
                key={type.id}
                onClick={() => handleSelectType(type)}
                className="w-full text-left bg-white rounded-xl p-4 border border-gray-200 hover:border-primary-400 transition-colors"
              >
                <div className="flex justify-between items-center">
                  <span className="font-medium text-gray-900">{type.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
                      {type.category}
                    </span>
                    <span
                      onClick={(e) => handleDeleteType(e, type.id!)}
                      className="text-gray-300 hover:text-red-500 text-sm transition-colors"
                      title="Delete"
                    >
                      ×
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {!showNewType ? (
            <button
              onClick={() => setShowNewType(true)}
              className="w-full text-primary-600 font-medium py-3 border border-dashed border-primary-300 rounded-xl hover:bg-primary-50 transition-colors"
            >
              + New Workout Type
            </button>
          ) : (
            <div className="bg-white rounded-xl p-4 border border-gray-200 space-y-3">
              <input
                type="text"
                value={newTypeName}
                onChange={(e) => setNewTypeName(e.target.value)}
                placeholder="e.g., Legs Glutes/Hammies, Upper Hypertrophy"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && handleCreateType()}
              />
              <select
                value={newTypeCategory}
                onChange={(e) => setNewTypeCategory(e.target.value as WorkoutCategory)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              >
                <option value="weights">Weights</option>
                <option value="cardio">Cardio</option>
                <option value="custom">Custom</option>
              </select>
              <div className="flex gap-2">
                <button
                  onClick={handleCreateType}
                  className="flex-1 bg-primary-600 text-white py-2 rounded-lg text-sm font-medium"
                >
                  Create
                </button>
                <button
                  onClick={() => { setShowNewType(false); setNewTypeName(''); }}
                  className="flex-1 bg-gray-100 text-gray-600 py-2 rounded-lg text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </PageWrapper>
    );
  }

  // ─── Step 2: Choose method (AI or Manual) ─────────────────

  if (step === 'choose-method') {
    return (
      <PageWrapper>
        <div className="space-y-4">
          <button
            onClick={() => setStep('select-type')}
            className="text-sm text-primary-600"
          >
            &larr; Back
          </button>
          <h2 className="font-semibold text-gray-800">{selectedType?.name}</h2>
          <p className="text-gray-600 text-sm">
            How would you like to build today's workout?
          </p>

          {/* AI Generate option */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <div>
              <h3 className="font-medium text-gray-900">Generate with AI</h3>
              <p className="text-sm text-gray-500 mt-1">
                AI will analyze your recent workouts and create a plan with progressive overload.
              </p>
            </div>

            <textarea
              value={aiNotes}
              onChange={(e) => setAiNotes(e.target.value)}
              placeholder="Any notes for today? (e.g., 'feeling tired', 'want to focus on shoulders', 'skip squats — knee pain')"
              rows={2}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none"
            />

            <button
              onClick={handleGenerateWorkout}
              disabled={aiLoading}
              className={`w-full font-semibold py-3 rounded-xl transition-colors ${
                aiLoading
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-primary-600 hover:bg-primary-700 text-white'
              }`}
            >
              {aiLoading ? 'Generating...' : 'Generate Workout'}
            </button>

            {aiError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm text-red-700">{aiError}</p>
              </div>
            )}
          </div>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className="flex-1 border-t border-gray-200" />
            <span className="text-xs text-gray-400 uppercase">or</span>
            <div className="flex-1 border-t border-gray-200" />
          </div>

          {/* Manual option */}
          <button
            onClick={() => {
              setSelectedExercises([]);
              setStep('pick-exercises');
            }}
            className="w-full text-left bg-white rounded-xl border border-gray-200 p-4 hover:border-primary-400 transition-colors"
          >
            <h3 className="font-medium text-gray-900">Build Manually</h3>
            <p className="text-sm text-gray-500 mt-1">
              Pick your own exercises and set up the workout yourself.
            </p>
          </button>
        </div>
      </PageWrapper>
    );
  }

  // ─── Step 3: Review AI-generated workout ──────────────────

  if (step === 'review-ai' && generatedWorkout) {
    return (
      <PageWrapper>
        <div className="space-y-4">
          <button
            onClick={() => setStep('choose-method')}
            className="text-sm text-primary-600"
          >
            &larr; Back
          </button>
          <h2 className="font-semibold text-gray-800">AI-Generated Workout</h2>

          {/* Rationale */}
          {generatedWorkout.rationale && (
            <div className="bg-primary-50 rounded-xl p-3 border border-primary-200">
              <p className="text-sm text-primary-800">{generatedWorkout.rationale}</p>
            </div>
          )}

          {/* Exercises — editable */}
          <div className="space-y-3">
            {selectedExercises.map((ex, exIdx) => (
              <div key={exIdx} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="flex justify-between items-center px-4 py-3 border-b border-gray-100">
                  <h3 className="font-medium text-gray-900 text-sm">{ex.exerciseName}</h3>
                  <button
                    onClick={() => removeGeneratedExercise(exIdx)}
                    className="text-gray-400 hover:text-red-500 text-sm"
                  >
                    Remove
                  </button>
                </div>
                {ex.notes && (
                  <div className="px-4 py-2 bg-yellow-50 border-b border-yellow-100">
                    <p className="text-xs text-yellow-700">{ex.notes}</p>
                  </div>
                )}
                <div className="divide-y divide-gray-50">
                  <div className="grid grid-cols-[40px_1fr_1fr] gap-2 px-4 py-2 text-xs text-gray-400 font-medium">
                    <span>Set</span>
                    <span>Weight</span>
                    <span>Reps</span>
                  </div>
                  {ex.sets.map((set, setIdx) => (
                    <div key={setIdx} className="grid grid-cols-[40px_1fr_1fr] gap-2 px-4 py-2 items-center">
                      <span className="text-sm text-gray-500">{set.setNumber}</span>
                      <input
                        type="number"
                        value={set.weight ?? ''}
                        onChange={(e) => updateGeneratedSet(exIdx, setIdx, {
                          weight: e.target.value ? Number(e.target.value) : undefined,
                        })}
                        placeholder="—"
                        className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm text-center"
                      />
                      <input
                        type="number"
                        value={set.reps ?? ''}
                        onChange={(e) => updateGeneratedSet(exIdx, setIdx, {
                          reps: e.target.value ? Number(e.target.value) : undefined,
                        })}
                        placeholder="—"
                        className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm text-center"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="space-y-2 sticky bottom-20 pt-4">
            <button
              onClick={handleAcceptAI}
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 rounded-xl transition-colors shadow-lg"
            >
              Start This Workout
            </button>
            <button
              onClick={() => handleGenerateWorkout()}
              disabled={aiLoading}
              className="w-full bg-gray-100 text-gray-700 font-medium py-2.5 rounded-xl hover:bg-gray-200 transition-colors text-sm"
            >
              {aiLoading ? 'Regenerating...' : 'Regenerate'}
            </button>
          </div>
        </div>
      </PageWrapper>
    );
  }

  // ─── Step 4: Pick exercises manually ──────────────────────

  return (
    <PageWrapper>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <button
              onClick={() => setStep(isConfigured() ? 'choose-method' : 'select-type')}
              className="text-sm text-primary-600 mb-1"
            >
              &larr; Back
            </button>
            <h2 className="font-semibold text-gray-800">{selectedType?.name}</h2>
          </div>
          <span className="text-sm text-gray-500">
            {selectedExercises.length} selected
          </span>
        </div>

        <input
          type="text"
          value={exerciseFilter}
          onChange={(e) => setExerciseFilter(e.target.value)}
          placeholder="Search exercises..."
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />

        <div className="space-y-4">
          {groupedExercises && Object.entries(groupedExercises)
            .sort(([a], [b]) => {
              const scoreA = scoreGroupRelevance(a);
              const scoreB = scoreGroupRelevance(b);
              if (scoreA !== scoreB) return scoreB - scoreA;
              return a.localeCompare(b);
            })
            .map(([group, exs]) => (
            <div key={group}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  {group}
                </h3>
                <button
                  onClick={() => {
                    setAddingToGroup(addingToGroup === group ? null : group);
                    setNewExerciseName('');
                  }}
                  className="text-xs text-primary-500 hover:text-primary-700 font-medium"
                >
                  + Add
                </button>
              </div>

              <div className="space-y-1">
                {exs.map((exercise) => {
                  const isSelected = selectedExercises.some(e => e.exerciseId === exercise.id);
                  return (
                    <button
                      key={exercise.id}
                      onClick={() => toggleExercise(exercise)}
                      className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors ${
                        isSelected
                          ? 'bg-primary-100 text-primary-700 font-medium'
                          : 'bg-white text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {isSelected ? '✓ ' : ''}{exercise.name}
                      {exercise.isCustom && (
                        <span className="ml-2 text-xs text-gray-400">custom</span>
                      )}
                    </button>
                  );
                })}

                {addingToGroup === group && (
                  <div className="flex gap-2 mt-1">
                    <input
                      type="text"
                      value={newExerciseName}
                      onChange={(e) => setNewExerciseName(e.target.value)}
                      placeholder={`New ${group.toLowerCase()} exercise...`}
                      className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm"
                      autoFocus
                      onKeyDown={(e) => e.key === 'Enter' && handleAddExercise(group)}
                    />
                    <button
                      onClick={() => handleAddExercise(group)}
                      className="bg-primary-600 text-white px-3 py-2 rounded-lg text-sm font-medium"
                    >
                      Add
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {!showNewGroup ? (
            <button
              onClick={() => setShowNewGroup(true)}
              className="w-full text-sm text-primary-600 font-medium py-3 border border-dashed border-primary-300 rounded-xl hover:bg-primary-50 transition-colors"
            >
              + New Muscle Group / Category
            </button>
          ) : (
            <div className="bg-white rounded-xl p-3 border border-gray-200 space-y-2">
              <input
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="e.g., Glutes, Forearms, Mobility"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && handleAddGroup()}
              />
              <div className="flex gap-2">
                <button
                  onClick={handleAddGroup}
                  className="flex-1 bg-primary-600 text-white py-2 rounded-lg text-sm font-medium"
                >
                  Create Group
                </button>
                <button
                  onClick={() => { setShowNewGroup(false); setNewGroupName(''); }}
                  className="flex-1 bg-gray-100 text-gray-600 py-2 rounded-lg text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {selectedExercises.length > 0 && (
          <div className="sticky bottom-20 pt-4">
            <button
              onClick={handleStartWorkout}
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 px-6 rounded-xl text-base transition-colors shadow-lg"
            >
              Start Workout ({selectedExercises.length} exercises)
            </button>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
