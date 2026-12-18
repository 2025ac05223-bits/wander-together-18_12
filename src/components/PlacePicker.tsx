import { X } from 'lucide-react';
import { PLACES, placeById } from '@/lib/places';
import { Select } from './ui';

interface PlacePickerProps {
  id: string;
  value: string[];
  onChange: (ids: string[]) => void;
  invalid?: boolean;
}

/** Multi-select for catalogue places, rendered as removable chips. */
export function PlacePicker({ id, value, onChange, invalid }: PlacePickerProps) {
  const available = PLACES.filter((p) => !value.includes(p.id));
  return (
    <div className="space-y-2">
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {value.map((pid) => {
            const p = placeById(pid);
            return (
              <li key={pid} className="inline-flex items-center gap-1 rounded-full bg-ocean-100 py-1 pl-3 pr-1 text-sm text-ocean-900">
                {p ? `${p.name}, ${p.country}` : pid}
                <button
                  type="button"
                  aria-label={`Remove ${p?.name ?? pid}`}
                  className="rounded-full p-0.5 hover:bg-ocean-200"
                  onClick={() => onChange(value.filter((v) => v !== pid))}
                >
                  <X className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <Select
        id={id}
        aria-invalid={invalid}
        value=""
        onChange={(e) => e.target.value && onChange([...value, e.target.value])}
      >
        <option value="">{value.length ? 'Add another place…' : 'Choose a place…'}</option>
        {available.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}, {p.country}
          </option>
        ))}
      </Select>
    </div>
  );
}
