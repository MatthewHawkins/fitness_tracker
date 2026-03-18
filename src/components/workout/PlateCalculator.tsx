import { useState, useMemo } from 'react';

interface PlateCalculatorProps {
  weight: number | undefined;
  onChange: (weight: number | undefined) => void;
  unit: 'lbs' | 'kg';
  barWeight?: number;
  includeBar?: boolean;
}

const LBS_PLATES = [45, 35, 25, 10, 5, 2.5];
const KG_PLATES = [20, 15, 10, 5, 2.5, 1.25];

export default function PlateCalculator({
  weight,
  onChange,
  unit,
  barWeight,
  includeBar = true,
}: PlateCalculatorProps) {
  const [plates, setPlates] = useState<Record<number, number>>(() => {
    // Try to decompose existing weight into plates
    if (!weight) return {};
    return decomposePlates(weight, unit, includeBar ? (barWeight ?? (unit === 'lbs' ? 45 : 20)) : 0);
  });

  const availablePlates = unit === 'lbs' ? LBS_PLATES : KG_PLATES;
  const bar = includeBar ? (barWeight ?? (unit === 'lbs' ? 45 : 20)) : 0;

  const totalWeight = useMemo(() => {
    const plateWeight = Object.entries(plates).reduce(
      (sum, [plate, count]) => sum + Number(plate) * count * 2, // *2 for both sides
      0
    );
    return bar + plateWeight;
  }, [plates, bar]);

  const updatePlate = (plate: number, delta: number) => {
    const newPlates = { ...plates };
    const current = newPlates[plate] || 0;
    const next = Math.max(0, current + delta);
    if (next === 0) {
      delete newPlates[plate];
    } else {
      newPlates[plate] = next;
    }
    setPlates(newPlates);

    const newWeight = bar + Object.entries(newPlates).reduce(
      (sum, [p, c]) => sum + Number(p) * c * 2, 0
    );
    onChange(newWeight > 0 ? newWeight : undefined);
  };

  const clearPlates = () => {
    setPlates({});
    onChange(includeBar && bar > 0 ? bar : undefined);
  };

  return (
    <div className="space-y-2">
      {/* Total display */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-500">
          {includeBar ? `Bar (${bar}${unit}) + plates per side` : 'Plates per side'}
        </span>
        <span className="text-sm font-semibold text-primary-600">
          = {totalWeight} {unit}
        </span>
      </div>

      {/* Plate buttons */}
      <div className="grid grid-cols-3 gap-1.5">
        {availablePlates.map((plate) => {
          const count = plates[plate] || 0;
          return (
            <div key={plate} className="flex items-center gap-1">
              <button
                onClick={() => updatePlate(plate, -1)}
                disabled={count === 0}
                className={`w-7 h-7 rounded text-xs font-bold flex items-center justify-center transition-colors ${
                  count === 0
                    ? 'bg-gray-100 text-gray-300'
                    : 'bg-red-100 text-red-600 hover:bg-red-200'
                }`}
              >
                -
              </button>
              <button
                onClick={() => updatePlate(plate, 1)}
                className={`flex-1 h-7 rounded text-xs font-medium flex items-center justify-center transition-colors ${
                  count > 0
                    ? 'bg-primary-100 text-primary-700 border border-primary-300'
                    : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
                }`}
              >
                {plate}{count > 0 ? ` ×${count}` : ''}
              </button>
              <button
                onClick={() => updatePlate(plate, 1)}
                className="w-7 h-7 rounded bg-green-100 text-green-600 hover:bg-green-200 text-xs font-bold flex items-center justify-center transition-colors"
              >
                +
              </button>
            </div>
          );
        })}
      </div>

      {/* Bar toggle & clear */}
      <div className="flex gap-2">
        <button
          onClick={clearPlates}
          className="text-xs text-gray-400 hover:text-gray-600"
        >
          Clear
        </button>
      </div>
    </div>
  );
}

// Decompose a total weight into plates (greedy algorithm)
function decomposePlates(
  totalWeight: number,
  unit: 'lbs' | 'kg',
  barWeight: number,
): Record<number, number> {
  const available = unit === 'lbs' ? LBS_PLATES : KG_PLATES;
  let remaining = (totalWeight - barWeight) / 2; // per side
  if (remaining <= 0) return {};

  const result: Record<number, number> = {};
  for (const plate of available) {
    const count = Math.floor(remaining / plate);
    if (count > 0) {
      result[plate] = count;
      remaining -= plate * count;
    }
  }
  return result;
}
