import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { LoadState } from '../../components/LoadState';
import { api, ApiError } from '../../lib/api';
import { useLoad } from '../../lib/useLoad';

interface FreeRoom {
  id: number;
  name: string;
  available_beds_count: number;
}

interface Props {
  propertyId: number;
  /** Set when the owner started from an empty bed on the Rooms page. */
  startRoom?: number;
  startBed?: number;
  onDone: () => void;
  onCancel: () => void;
}

export function AddTenantForm({ propertyId, startRoom, startBed, onDone, onCancel }: Props) {
  const { t } = useTranslation();
  const rooms = useLoad<FreeRoom[]>(`/management/properties/${propertyId}/rooms`);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('');
  const [room, setRoom] = useState(startRoom ?? 0);
  const [bed, setBed] = useState(startBed ?? 0);
  const [rent, setRent] = useState('');
  const [deposit, setDeposit] = useState('');
  const [notice, setNotice] = useState('30');
  const [aadhaar, setAadhaar] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const digits = (value: string, length: number) => value.replace(/\D/g, '').slice(0, length);

  function firstProblem() {
    if (name.trim().length < 3) return 'badTenantName';
    if (!/^[6-9]\d{9}$/.test(phone)) return 'phoneInvalid';
    if (!room || !bed) return 'badBed';
    if (!Number(rent)) return 'badRent';
    if (aadhaar && aadhaar.length !== 12) return 'badAadhaar';
    return null;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const found = firstProblem();
    setProblem(found);
    if (found) return;
    setBusy(true);
    try {
      await api.post('/management/add/property/user', {
        role: 'tenant',
        property_id: propertyId,
        name: name.trim(),
        phone_number: phone,
        country_code: '+91',
        ...(gender && { gender }),
        ...(aadhaar && { aadhar_number: aadhaar }),
        room_id: room,
        bed_id: bed,
        rent_amount: Number(rent),
        deposite_amount: Number(deposit || 0),
        notice_period: Number(notice || 30),
      });
      onDone();
    } catch (e) {
      // The backend can save the tenant and still answer 500, so say to check before retrying.
      const unsure = e instanceof ApiError && (e.status === 500 || e.status === 0);
      setProblem(unsure ? 'tenantMaybeSaved' : 'tenantNotSaved');
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={(e) => void submit(e)} noValidate>
      <label>
        {t('tenantName')}
        <input value={name} maxLength={100} autoFocus onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        {t('tenantPhone')}
        <input
          type="tel"
          inputMode="numeric"
          value={phone}
          onChange={(e) => setPhone(digits(e.target.value, 10))}
        />
      </label>
      <div className="choice" role="group">
        {['male', 'female'].map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={gender === value}
            onClick={() => setGender(value)}
          >
            {t(value)}
          </button>
        ))}
      </div>

      {!rooms.data ? (
        <LoadState error={rooms.error} onRetry={rooms.reload} />
      ) : rooms.data.length === 0 ? (
        <p className="error">{t('noFreeBeds')}</p>
      ) : (
        <label>
          {t('room')}
          <select
            value={room}
            onChange={(e) => {
              setRoom(Number(e.target.value));
              setBed(0);
            }}
          >
            <option value={0}>{t('choose')}</option>
            {rooms.data.map((r) => (
              <option key={r.id} value={r.id}>
                {t('roomOption', { name: r.name, count: r.available_beds_count })}
              </option>
            ))}
          </select>
        </label>
      )}
      {room > 0 && <FreeBeds roomId={room} selected={bed} onSelect={setBed} />}

      <div className="pair">
        <label>
          {t('rent')}
          <input
            inputMode="numeric"
            value={rent}
            onChange={(e) => setRent(digits(e.target.value, 7))}
          />
        </label>
        <label>
          {t('deposit')}
          <input
            inputMode="numeric"
            value={deposit}
            onChange={(e) => setDeposit(digits(e.target.value, 7))}
          />
        </label>
      </div>
      <label>
        {t('noticeDays')}
        <input
          inputMode="numeric"
          value={notice}
          onChange={(e) => setNotice(digits(e.target.value, 3))}
        />
      </label>
      <label>
        {t('aadhaar')}
        <input
          inputMode="numeric"
          autoComplete="off"
          value={aadhaar}
          onChange={(e) => setAadhaar(digits(e.target.value, 12))}
        />
      </label>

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

function FreeBeds({
  roomId,
  selected,
  onSelect,
}: {
  roomId: number;
  selected: number;
  onSelect: (id: number) => void;
}) {
  const { t } = useTranslation();
  const { data, error, reload } = useLoad<
    { id: number; bed_number: string; is_occupied: boolean }[]
  >(`/management/room/${roomId}/beds`);
  if (!data) return <LoadState error={error} onRetry={reload} />;

  return (
    <div className="choice" role="group" aria-label={t('bed')}>
      {data
        .filter((b) => !b.is_occupied)
        .map((b) => (
          <button
            key={b.id}
            type="button"
            aria-pressed={selected === b.id}
            onClick={() => onSelect(b.id)}
          >
            {t('bed')} {b.bed_number.replace('Bed-', '')}
          </button>
        ))}
    </div>
  );
}
