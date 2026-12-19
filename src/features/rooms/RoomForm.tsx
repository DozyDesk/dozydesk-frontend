import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../../lib/api';
import type { Room } from './types';

const SHARING = [1, 2, 3, 4, 5, 6];
const TYPES = ['nonac', 'ac'] as const;

interface Props {
  propertyId: number;
  floors: number;
  room?: Room;
  onDone: () => void;
  onCancel: () => void;
}

export function RoomForm({ propertyId, floors, room, onDone, onCancel }: Props) {
  const { t } = useTranslation();
  const [name, setName] = useState(room?.name ?? '');
  const [capacity, setCapacity] = useState(room?.capacity ?? 0);
  const [floor, setFloor] = useState(room?.floor ?? 1);
  const [type, setType] = useState<Room['room_type']>(room?.room_type ?? 'nonac');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // A room cannot shrink below the number of people already in it.
  const occupied = room?.beds.filter((b) => b.is_occupied).length ?? 0;
  const floorCount = Math.max(floors, room?.floor ?? 1);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return setProblem('badRoomName');
    if (!capacity) return setProblem('badSharing');
    setProblem(null);
    setBusy(true);
    const values = { name: name.trim(), capacity, floor, room_type: type };
    try {
      if (room) await api.put(`/management/update/room/${room.id}`, values);
      else await api.post('/management/add/room', { ...values, property: propertyId });
      onDone();
    } catch {
      setProblem('roomNotSaved');
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={(e) => void submit(e)} noValidate>
      <label>
        {t('roomName')}
        <input value={name} maxLength={50} autoFocus onChange={(e) => setName(e.target.value)} />
      </label>
      <fieldset>
        <legend>{t('sharing')}</legend>
        <div className="choice">
          {SHARING.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={capacity === n}
              disabled={n < occupied}
              onClick={() => setCapacity(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </fieldset>
      <label>
        {t('floor')}
        <select value={floor} onChange={(e) => setFloor(Number(e.target.value))}>
          {Array.from({ length: floorCount }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <div className="choice" role="group">
        {TYPES.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={type === value}
            onClick={() => setType(value)}
          >
            {t(`room_${value}`)}
          </button>
        ))}
      </div>
      {problem && (
        <p className="error" role="alert">
          {t(problem)}
        </p>
      )}
      <button className="button" disabled={busy}>
        {busy ? t('pleaseWait') : t('save')}
      </button>
      <button type="button" className="button secondary" disabled={busy} onClick={onCancel}>
        {t('cancel')}
      </button>
    </form>
  );
}
