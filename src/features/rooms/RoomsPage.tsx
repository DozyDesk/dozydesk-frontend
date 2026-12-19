import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  MdAdd,
  MdBed,
  MdDelete,
  MdEdit,
  MdGridView,
  MdMeetingRoom,
  MdPersonAdd,
  MdTableRows,
} from 'react-icons/md';
import { Link, useSearchParams } from 'react-router';
import { LoadState } from '../../components/LoadState';
import { Modal } from '../../components/Modal';
import { EmptyState, Meter, PageHeader, Pager, SearchBox, Segmented } from '../../components/ui';
import { useConfirm } from '../../components/useConfirm';
import { api } from '../../lib/api';
import { useOwnerContext, type Property } from '../../lib/ownerContext';
import { useLoad } from '../../lib/useLoad';
import { RoomForm } from './RoomForm';
import type { Bed, Room } from './types';

type View = 'board' | 'table';
const VIEW_KEY = 'dozydesk-rooms-view';

const bedNumber = (bed: Bed) => bed.bed_number.replace('Bed-', '');
const addTenantLink = (room: Room, bed: Bed) => `/tenants?room=${room.id}&bed=${bed.id}`;

export function RoomsPage() {
  const { t } = useTranslation();
  const { property } = useOwnerContext();
  const [params] = useSearchParams();
  if (!property) return null;
  if (!property.is_active) {
    return <EmptyState icon={<MdBed />} text={t('roomsAfterActivation')} />;
  }
  // A new "open" from quick search starts the page again with that room shown.
  return <Rooms key={`${property.id}-${params.get('open') ?? ''}`} property={property} />;
}

function Rooms({ property }: { property: Property }) {
  const { t } = useTranslation();
  const { can } = useOwnerContext();
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') ?? '');
  const [show, setShow] = useState<'all' | 'empty'>('all');
  const [view, setView] = useState<View>(() =>
    localStorage.getItem(VIEW_KEY) === 'table' ? 'table' : 'board',
  );
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Room | 'new' | undefined>(
    params.has('add') ? 'new' : undefined,
  );
  const [openId, setOpenId] = useState(Number(params.get('open')) || undefined);
  const [failed, setFailed] = useState(false);
  const { ask, confirmBox } = useConfirm();
  const { data, error, reload } = useLoad<{ results: Room[]; total_pages: number }>(
    `/management/properties/rooms?page_number=${page}&page_size=60`,
    {
      property_id: property.id,
      search_query: search,
      filters: show === 'empty' ? { vacancy_type: ['vacant', 'semi_vacant'] } : {},
    },
  );
  const opened = data?.results.find((r) => r.id === openId);

  const closeForm = () => {
    setEditing(undefined);
    setParams(
      (p) => {
        p.delete('add');
        return p;
      },
      { replace: true },
    );
  };

  async function remove(room: Room) {
    setOpenId(undefined);
    if (!(await ask(t('confirmDeleteRoom', { name: room.name })))) return;
    setFailed(false);
    try {
      await api.delete(`/management/delete/room/${room.id}`);
      reload();
    } catch {
      setFailed(true);
    }
  }

  const changeView = (next: View) => {
    localStorage.setItem(VIEW_KEY, next);
    setView(next);
  };

  return (
    <div className="page">
      <PageHeader title={t('navRooms')} subtitle={t('roomsHint')} Icon={MdBed}>
        {can.manageRooms && (
          <button type="button" className="button" onClick={() => setEditing('new')}>
            <MdAdd aria-hidden /> {t('addRoom')}
          </button>
        )}
      </PageHeader>

      <div className="toolbar">
        <SearchBox
          label={t('searchRoom')}
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
        />
        <div className="actions">
          <Segmented
            label={t('navRooms')}
            value={show}
            onChange={(value) => {
              setShow(value);
              setPage(1);
            }}
            options={[
              { value: 'all', label: t('allRooms') },
              { value: 'empty', label: t('withEmptyBeds') },
            ]}
          />
          <Segmented
            label={t('viewLabel')}
            value={view}
            onChange={changeView}
            options={[
              { value: 'board', label: t('view_board'), Icon: MdGridView },
              { value: 'table', label: t('view_table'), Icon: MdTableRows },
            ]}
          />
        </div>
      </div>

      {failed && (
        <p className="error" role="alert">
          {t('errorGeneric')}
        </p>
      )}

      {!data ? (
        <LoadState error={error} onRetry={reload} />
      ) : data.results.length === 0 ? (
        <EmptyState icon={<MdMeetingRoom />} text={t('noRooms')} />
      ) : view === 'board' ? (
        <Board rooms={data.results} onOpen={setOpenId} />
      ) : (
        <BedTable rooms={data.results} onOpen={setOpenId} />
      )}

      <Pager page={page} total={data?.total_pages ?? 1} onChange={setPage} />

      {opened && (
        <Modal
          title={t('roomTitle', { name: opened.name })}
          aside={opened.room_type === 'ac' ? <span className="tag">AC</span> : undefined}
          onClose={() => setOpenId(undefined)}
        >
          <RoomPanel
            room={opened}
            canManage={can.manageRooms}
            onEdit={() => {
              setOpenId(undefined);
              setEditing(opened);
            }}
            onDelete={() => void remove(opened)}
          />
        </Modal>
      )}

      {editing && can.manageRooms && (
        <Modal title={t(editing === 'new' ? 'addRoom' : 'editRoom')} onClose={closeForm}>
          <RoomForm
            propertyId={property.id}
            floors={property.floors}
            room={editing === 'new' ? undefined : editing}
            onDone={() => {
              closeForm();
              reload();
            }}
            onCancel={closeForm}
          />
        </Modal>
      )}
      {confirmBox}
    </div>
  );
}

function Legend() {
  const { t } = useTranslation();
  return (
    <div className="legend">
      <span>
        <span className="bed-dot taken" aria-hidden /> {t('taken')}
      </span>
      <span>
        <span className="bed-dot free" aria-hidden /> {t('empty')}
      </span>
    </div>
  );
}

function Board({ rooms, onOpen }: { rooms: Room[]; onOpen: (id: number) => void }) {
  const { t } = useTranslation();
  const floors = new Map<number, Room[]>();
  for (const room of rooms) floors.set(room.floor, [...(floors.get(room.floor) ?? []), room]);

  return (
    <div className="board">
      <Legend />
      {[...floors.entries()]
        .sort(([a], [b]) => a - b)
        .map(([floor, list]) => {
          const beds = list.flatMap((r) => r.beds);
          const free = beds.filter((b) => !b.is_occupied).length;
          return (
            <section key={floor} className="floor">
              <div className="floor-head">
                <h2>{t('floorNumber', { floor })}</h2>
                <span className="note">{t('floorSummary', { beds: beds.length, free })}</span>
                <Meter value={beds.length - free} total={beds.length} />
              </div>
              <ul className="room-grid">
                {list.map((room) => (
                  <li key={room.id}>
                    <RoomCard room={room} onOpen={() => onOpen(room.id)} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
    </div>
  );
}

function RoomCard({ room, onOpen }: { room: Room; onOpen: () => void }) {
  const { t } = useTranslation();
  const free = room.beds.filter((b) => !b.is_occupied).length;
  const status = free ? t('freeCount', { count: free }) : t('full');
  return (
    <button
      type="button"
      className="room-card"
      aria-label={`${t('roomTitle', { name: room.name })}, ${status}`}
      onClick={onOpen}
    >
      <span className="room-card-head">
        <strong>{room.name}</strong>
        {room.room_type === 'ac' && <span className="tag">AC</span>}
      </span>
      <span className="bed-dots" aria-hidden>
        {room.beds.map((bed) => (
          <span
            key={bed.id}
            className={`bed-dot ${bed.is_occupied ? 'taken' : 'free'}`}
            title={`${t('bed')} ${bedNumber(bed)}: ${
              bed.is_occupied ? bed.tenant_name || t('taken') : t('empty')
            }`}
          >
            {bedNumber(bed)}
          </span>
        ))}
      </span>
      <span className={free ? 'room-status free' : 'room-status'}>{status}</span>
    </button>
  );
}

function BedTable({ rooms, onOpen }: { rooms: Room[]; onOpen: (id: number) => void }) {
  const { t } = useTranslation();
  return (
    <div className="card table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>{t('room')}</th>
            <th>{t('floor')}</th>
            <th>{t('roomType')}</th>
            <th>{t('bed')}</th>
            <th>{t('col_tenant')}</th>
            <th>{t('status')}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rooms.flatMap((room) =>
            room.beds.map((bed) => (
              <tr key={bed.id}>
                <td>
                  <button type="button" className="cell-link" onClick={() => onOpen(room.id)}>
                    {room.name}
                  </button>
                </td>
                <td>{room.floor}</td>
                <td>{t(`room_${room.room_type}`)}</td>
                <td>{bedNumber(bed)}</td>
                <td>
                  {bed.is_occupied ? (
                    bed.tenant_name || t('taken')
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td>
                  <span className={`badge ${bed.is_occupied ? 'brand' : 'green'}`}>
                    {t(bed.is_occupied ? 'taken' : 'empty')}
                  </span>
                </td>
                <td className="end">
                  {!bed.is_occupied && (
                    <Link className="link" to={addTenantLink(room, bed)}>
                      <MdPersonAdd aria-hidden /> {t('addTenant')}
                    </Link>
                  )}
                </td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  );
}

function RoomPanel({
  room,
  canManage,
  onEdit,
  onDelete,
}: {
  room: Room;
  canManage: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useTranslation();
  const taken = room.beds.filter((b) => b.is_occupied).length;
  return (
    <>
      <p className="note">
        {t('floorNumber', { floor: room.floor })} · {t(`room_${room.room_type}`)} ·{' '}
        {t('floorSummary', { beds: room.beds.length, free: room.beds.length - taken })}
      </p>
      <ul className="bed-list">
        {room.beds.map((bed) => (
          <li key={bed.id} className={bed.is_occupied ? 'taken' : 'free'}>
            <span className={`bed-dot ${bed.is_occupied ? 'taken' : 'free'}`} aria-hidden>
              {bedNumber(bed)}
            </span>
            <span>
              <strong>
                {t('bed')} {bedNumber(bed)}
              </strong>
              <span className="note">
                {bed.is_occupied ? bed.tenant_name || t('taken') : t('empty')}
              </span>
            </span>
            {!bed.is_occupied && (
              <Link className="button small" to={addTenantLink(room, bed)}>
                <MdPersonAdd aria-hidden /> {t('addTenant')}
              </Link>
            )}
          </li>
        ))}
      </ul>
      {canManage && (
        <div className="panel-actions">
          <button type="button" className="button secondary" onClick={onEdit}>
            <MdEdit aria-hidden /> {t('editRoom')}
          </button>
          {taken ? (
            <p className="note">{t('cannotDelete')}</p>
          ) : (
            <button type="button" className="button danger" onClick={onDelete}>
              <MdDelete aria-hidden /> {t('delete')}
            </button>
          )}
        </div>
      )}
    </>
  );
}
