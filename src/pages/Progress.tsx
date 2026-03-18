import { useState, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar,
} from 'recharts';
import PageWrapper from '../components/layout/PageWrapper';
import { db } from '../services/db/database';

type ViewMode = 'exercise' | 'volume';

export default function Progress() {
  const [viewMode, setViewMode] = useState<ViewMode>('exercise');
  const [selectedExercise, setSelectedExercise] = useState<string>('');

  const workouts = useLiveQuery(
    () => db.workouts.filter(w => w.isCompleted).sortBy('date')
  );

  // Get all unique exercise names from completed workouts
  const exerciseNames = useMemo(() => {
    if (!workouts) return [];
    const names = new Set<string>();
    for (const w of workouts) {
      for (const ex of w.exercises) {
        if (ex.sets.some(s => s.completed && s.weight)) {
          names.add(ex.exerciseName);
        }
      }
    }
    return Array.from(names).sort();
  }, [workouts]);

  // Auto-select first exercise
  const activeExercise = selectedExercise || exerciseNames[0] || '';

  // Per-exercise weight progression data
  const exerciseData = useMemo(() => {
    if (!workouts || !activeExercise) return [];
    return workouts
      .filter(w => w.exercises.some(ex => ex.exerciseName === activeExercise))
      .map(w => {
        const ex = w.exercises.find(e => e.exerciseName === activeExercise)!;
        const completedSets = ex.sets.filter(s => s.completed && s.weight);
        if (completedSets.length === 0) return null;
        const maxWeight = Math.max(...completedSets.map(s => s.weight!));
        const totalVolume = completedSets.reduce((sum, s) => sum + (s.weight || 0) * (s.reps || 0), 0);
        const bestSet = completedSets.reduce((best, s) =>
          (s.weight || 0) > (best.weight || 0) ? s : best
        , completedSets[0]);
        return {
          date: new Date(w.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          maxWeight,
          volume: totalVolume,
          bestSet: `${bestSet.weight}x${bestSet.reps}`,
        };
      })
      .filter(Boolean) as { date: string; maxWeight: number; volume: number; bestSet: string }[];
  }, [workouts, activeExercise]);

  // Per-workout volume data
  const volumeData = useMemo(() => {
    if (!workouts) return [];
    return workouts.map(w => {
      const totalVolume = w.exercises.reduce(
        (sum, ex) => sum + ex.sets.reduce(
          (setSum, s) => setSum + (s.completed && s.weight && s.reps ? s.weight * s.reps : 0), 0
        ), 0
      );
      return {
        date: new Date(w.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        type: w.workoutTypeName,
        volume: totalVolume,
        sets: w.exercises.reduce((sum, ex) => sum + ex.sets.filter(s => s.completed).length, 0),
        duration: w.duration || 0,
      };
    });
  }, [workouts]);

  if (!workouts) return null;

  if (workouts.length === 0) {
    return (
      <PageWrapper>
        <div className="bg-white rounded-xl p-6 text-center text-gray-500 border border-gray-200">
          <p className="mb-1">No workout data yet</p>
          <p className="text-sm">Complete some workouts to see your progress!</p>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="space-y-6">
        {/* View toggle */}
        <div className="flex bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setViewMode('exercise')}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
              viewMode === 'exercise' ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-500'
            }`}
          >
            By Exercise
          </button>
          <button
            onClick={() => setViewMode('volume')}
            className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${
              viewMode === 'volume' ? 'bg-white text-primary-600 shadow-sm' : 'text-gray-500'
            }`}
          >
            Total Volume
          </button>
        </div>

        {viewMode === 'exercise' && (
          <>
            <select
              value={activeExercise}
              onChange={(e) => setSelectedExercise(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              {exerciseNames.map(name => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>

            {exerciseData.length > 0 ? (
              <>
                <div className="bg-white rounded-xl border border-gray-200 p-4">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">Max Weight</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={exerciseData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="maxWeight"
                        stroke="#4f46e5"
                        strokeWidth={2}
                        dot={{ fill: '#4f46e5', r: 4 }}
                        name="Max Weight"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 p-4">
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">Exercise Volume</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={exerciseData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="volume" fill="#818cf8" radius={[4, 4, 0, 0]} name="Volume" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  <h3 className="text-sm font-semibold text-gray-700 px-4 py-3 border-b border-gray-100">
                    Session History
                  </h3>
                  <div className="divide-y divide-gray-50">
                    <div className="grid grid-cols-3 gap-2 px-4 py-2 text-xs text-gray-400 font-medium">
                      <span>Date</span>
                      <span>Best Set</span>
                      <span>Volume</span>
                    </div>
                    {[...exerciseData].reverse().map((d, i) => (
                      <div key={i} className="grid grid-cols-3 gap-2 px-4 py-2 text-sm">
                        <span className="text-gray-600">{d.date}</span>
                        <span className="text-gray-900 font-medium">{d.bestSet}</span>
                        <span className="text-gray-600">{d.volume.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="bg-white rounded-xl p-6 text-center text-gray-400 border border-gray-200">
                No data for this exercise yet
              </div>
            )}
          </>
        )}

        {viewMode === 'volume' && (
          <>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Workout Volume Over Time</h3>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={volumeData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    labelFormatter={(_, payload) => {
                      const item = payload?.[0]?.payload;
                      return item ? `${item.date} — ${item.type}` : '';
                    }}
                  />
                  <Bar dataKey="volume" fill="#4f46e5" radius={[4, 4, 0, 0]} name="Total Volume" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <h3 className="text-sm font-semibold text-gray-700 px-4 py-3 border-b border-gray-100">
                Recent Sessions
              </h3>
              <div className="divide-y divide-gray-50">
                <div className="grid grid-cols-4 gap-2 px-4 py-2 text-xs text-gray-400 font-medium">
                  <span>Date</span>
                  <span>Type</span>
                  <span>Volume</span>
                  <span>Duration</span>
                </div>
                {[...volumeData].reverse().slice(0, 20).map((d, i) => (
                  <div key={i} className="grid grid-cols-4 gap-2 px-4 py-2 text-sm">
                    <span className="text-gray-600">{d.date}</span>
                    <span className="text-gray-900 truncate">{d.type}</span>
                    <span className="text-gray-600">{d.volume.toLocaleString()}</span>
                    <span className="text-gray-600">{d.duration ? `${d.duration}m` : '—'}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </PageWrapper>
  );
}
