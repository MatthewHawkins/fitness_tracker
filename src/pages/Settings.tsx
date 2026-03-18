import { useState, useEffect, useRef } from 'react';
import PageWrapper from '../components/layout/PageWrapper';
import { db } from '../services/db/database';
import { loadTestData } from '../services/db/testData';
import type { UserPreferences } from '../types';

const DEFAULT_PREFERENCES: UserPreferences = {
  weightUnit: 'lbs',
  distanceUnit: 'miles',
  restTimerDefault: 90,
  aiProvider: 'none',
  aiApiKey: '',
};

function loadPreferences(): UserPreferences {
  const saved = localStorage.getItem('fittrack_preferences');
  if (saved) {
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(saved) };
  }
  return DEFAULT_PREFERENCES;
}

function savePreferences(prefs: UserPreferences) {
  localStorage.setItem('fittrack_preferences', JSON.stringify(prefs));
}

export default function Settings() {
  const [prefs, setPrefs] = useState<UserPreferences>(loadPreferences);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    savePreferences(prefs);
  }, [prefs]);

  const update = <K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
  };

  const handleExport = async () => {
    try {
      const data = {
        version: 1,
        exportedAt: new Date().toISOString(),
        preferences: prefs,
        workoutTypes: await db.workoutTypes.toArray(),
        exercises: await db.exercises.toArray(),
        workouts: await db.workouts.toArray(),
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fittrack-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setExportStatus('Data exported successfully!');
      setTimeout(() => setExportStatus(null), 3000);
    } catch {
      setExportStatus('Export failed.');
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);

      if (!data.version || !data.workouts) {
        setImportStatus('Invalid file format.');
        return;
      }

      // Clear existing data
      await db.workouts.clear();
      await db.exercises.clear();
      await db.workoutTypes.clear();

      // Import
      if (data.workoutTypes?.length) {
        await db.workoutTypes.bulkAdd(data.workoutTypes);
      }
      if (data.exercises?.length) {
        await db.exercises.bulkAdd(data.exercises);
      }
      if (data.workouts?.length) {
        await db.workouts.bulkAdd(data.workouts);
      }
      if (data.preferences) {
        setPrefs({ ...DEFAULT_PREFERENCES, ...data.preferences });
      }

      setImportStatus(`Imported ${data.workouts.length} workouts successfully!`);
      setTimeout(() => setImportStatus(null), 3000);
    } catch {
      setImportStatus('Import failed. Invalid file.');
    }

    // Reset file input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClearData = async () => {
    if (!window.confirm('Are you sure you want to delete all workout data? This cannot be undone.')) {
      return;
    }
    await db.workouts.clear();
    await db.exercises.clear();
    await db.workoutTypes.clear();
    window.location.reload();
  };

  return (
    <PageWrapper>
      <div className="space-y-6">
        {/* Units */}
        <section className="bg-white rounded-xl p-4 border border-gray-200">
          <h2 className="font-semibold text-gray-800 mb-3">Units</h2>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <label className="text-sm text-gray-600">Weight</label>
              <select
                value={prefs.weightUnit}
                onChange={(e) => update('weightUnit', e.target.value as 'lbs' | 'kg')}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
              >
                <option value="lbs">lbs</option>
                <option value="kg">kg</option>
              </select>
            </div>
            <div className="flex justify-between items-center">
              <label className="text-sm text-gray-600">Distance</label>
              <select
                value={prefs.distanceUnit}
                onChange={(e) => update('distanceUnit', e.target.value as 'miles' | 'km')}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
              >
                <option value="miles">miles</option>
                <option value="km">km</option>
              </select>
            </div>
            <div className="flex justify-between items-center">
              <label className="text-sm text-gray-600">Default Rest Timer</label>
              <select
                value={prefs.restTimerDefault}
                onChange={(e) => update('restTimerDefault', Number(e.target.value))}
                className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
              >
                <option value={30}>30s</option>
                <option value={60}>60s</option>
                <option value={90}>90s</option>
                <option value={120}>2 min</option>
                <option value={180}>3 min</option>
                <option value={300}>5 min</option>
              </select>
            </div>
          </div>
        </section>

        {/* AI Settings */}
        <section className="bg-white rounded-xl p-4 border border-gray-200">
          <h2 className="font-semibold text-gray-800 mb-3">AI Provider</h2>
          <div className="space-y-3">
            <select
              value={prefs.aiProvider}
              onChange={(e) => update('aiProvider', e.target.value as UserPreferences['aiProvider'])}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            >
              <option value="none">None (Manual Only)</option>
              <option value="claude">Claude (Anthropic)</option>
              <option value="openai">OpenAI</option>
            </select>
            {prefs.aiProvider !== 'none' && (
              <div>
                <label className="block text-sm text-gray-600 mb-1">API Key</label>
                <input
                  type="password"
                  value={prefs.aiApiKey}
                  onChange={(e) => update('aiApiKey', e.target.value)}
                  placeholder="Enter your API key"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Your key is stored locally and never sent to our servers.
                </p>
                {prefs.aiProvider === 'claude' && (
                  <p className="text-xs text-amber-600 mt-1">
                    Claude requires the local proxy. Run: node proxy-server.mjs
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Data Management */}
        <section className="bg-white rounded-xl p-4 border border-gray-200">
          <h2 className="font-semibold text-gray-800 mb-3">Data</h2>
          <div className="space-y-3">
            <button
              onClick={handleExport}
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-2.5 rounded-lg text-sm transition-colors"
            >
              Export All Data (JSON)
            </button>
            {exportStatus && (
              <p className="text-sm text-green-600">{exportStatus}</p>
            )}

            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2.5 rounded-lg text-sm transition-colors"
              >
                Import Data (JSON)
              </button>
              <p className="text-xs text-gray-400 mt-1">
                Warning: importing will replace all existing data.
              </p>
            </div>
            {importStatus && (
              <p className="text-sm text-green-600">{importStatus}</p>
            )}

            <button
              onClick={async () => {
                const count = await loadTestData();
                setImportStatus(`Loaded ${count} test workouts!`);
                setTimeout(() => setImportStatus(null), 3000);
              }}
              className="w-full bg-amber-50 hover:bg-amber-100 text-amber-700 font-medium py-2.5 rounded-lg text-sm transition-colors"
            >
              Load Test Data (27 workouts)
            </button>

            <button
              onClick={handleClearData}
              className="w-full bg-red-50 hover:bg-red-100 text-red-600 font-medium py-2.5 rounded-lg text-sm transition-colors"
            >
              Clear All Data
            </button>
          </div>
        </section>
      </div>
    </PageWrapper>
  );
}
