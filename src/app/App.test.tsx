import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { useSession } from '../lib/session';
import { App } from './App';

afterEach(() => {
  cleanup();
  useSession.getState().clear();
  vi.unstubAllGlobals();
});

const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

function enterPhoneAndPassword() {
  fireEvent.change(screen.getByLabelText('Your phone number'), { target: { value: '9000000001' } });
  fireEvent.click(screen.getByRole('button', { name: 'Login with password' }));
}

async function logInAs(role: string) {
  const user = { id: 1, full_name: 'Test Person', phone_number: '9000000001', role };
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(reply(200, { data: {} }))
      .mockResolvedValueOnce(reply(200, { data: { access: 'a', refresh: 'r', user } })),
  );
  render(<App />);
  enterPhoneAndPassword();
  fireEvent.change(await screen.findByLabelText('Password'), { target: { value: 'x' } });
  fireEvent.click(screen.getByRole('button', { name: 'Login' }));
}

test('an owner logs in and sees the menu', async () => {
  await logInAs('owner');
  expect(await screen.findByRole('link', { name: 'Rooms' })).toBeDefined();
});

test('home shows the figures and only open complaints', async () => {
  const summary = {
    month_collection: 125000,
    this_month_due: 8000,
    total_collection: 0,
    all_time_due: 0,
    total_deposit: 0,
    pending_payment_approval: 2,
    available_beds: 4,
    tenant_on_notice: 0,
  };
  const complaint = (id: number, title: string, complaint_status: string) => ({
    id,
    title,
    description: 'd',
    submitted_by_name: 'n',
    complaint_status,
  });
  useSession
    .getState()
    .signIn(
      { access: 'a', refresh: 'r' },
      { id: 1, full_name: 'Test Person', phone_number: '9000000001', role: 'owner' },
    );
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.endsWith('/properties/my'))
        return reply(200, {
          data: [{ id: 7, name: 'Test PG', is_active: true, my_role: 'owner' }],
        });
      if (url.endsWith('/agreement')) return reply(200, { data: { agreement: null } });
      if (url.endsWith('/summary'))
        return reply(200, {
          data: { property_summary: summary, all_properties_summary: summary },
        });
      return reply(200, {
        data: {
          results: [complaint(1, 'No water', 'open'), complaint(2, 'Old issue', 'resolved')],
        },
      });
    }),
  );
  render(<App />);

  expect(await screen.findByText('₹1,25,000')).toBeDefined();
  expect(screen.getByText('2 payments are waiting for your approval')).toBeDefined();
  expect(await screen.findByText('No water')).toBeDefined();
  expect(screen.queryByText('Old issue')).toBeNull();
});

test('the super admin opens a waiting property and approves it', async () => {
  const waiting = {
    id: 5,
    name: 'New PG',
    city: 'c',
    state: 's',
    address: 'a',
    pincode: '560001',
    property_type: 'men',
    contact_number: null,
    floors: 1,
    rooms: 1,
    beds: 2,
    created_at: '2026-12-01T00:00:00Z',
    status: 'waiting',
    owner_name: 'Owner',
    owner_phone: '9000000002',
    agreement: {
      id: 3,
      rate_per_bed: 50,
      beds: 2,
      monthly_charge: 100,
      terms: 'x',
      accepted_at: '2026-12-20T00:00:00Z',
    },
  };
  const fetch = vi.fn(async (_url: string, init?: RequestInit) =>
    init?.method === 'POST'
      ? reply(200, { data: {} })
      : reply(200, { data: { results: [waiting], total_pages: 1, default_terms: '' } }),
  );
  vi.stubGlobal('fetch', fetch);
  window.history.pushState({}, '', '/properties');
  useSession
    .getState()
    .signIn(
      { access: 'a', refresh: 'r' },
      { id: 1, full_name: 'Admin', phone_number: '9000000000', role: 'admin' },
    );
  render(<App />);

  fireEvent.click(await screen.findByRole('button', { name: 'New PG' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Activate' }));
  fireEvent.click(screen.getByRole('button', { name: 'Yes' }));

  await vi.waitFor(() =>
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/admin\/properties\/5\/status$/),
      expect.objectContaining({ method: 'POST', body: '{"active":true}' }),
    ),
  );
  window.history.pushState({}, '', '/');
});

test('the super admin dashboard shows totals', async () => {
  const summary = {
    properties: { waiting: 3, active: 7, inactive: 1 },
    owners: 6,
    beds: 40,
    occupied_beds: 30,
    tenants: 29,
    monthly_charge: 2500,
  };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      reply(200, {
        data: url.endsWith('/summary')
          ? summary
          : { results: [], total_pages: 1, default_terms: '' },
      }),
    ),
  );
  useSession
    .getState()
    .signIn(
      { access: 'a', refresh: 'r' },
      { id: 1, full_name: 'Admin', phone_number: '9000000000', role: 'admin' },
    );
  render(<App />);

  expect(await screen.findByText('30 of 40')).toBeDefined();
  expect(screen.getByText('₹2,500')).toBeDefined();
  expect(screen.getByText('No property is waiting for approval.')).toBeDefined();
});

test('an owner accepts the agreement for a waiting property', async () => {
  const agreement = {
    id: 3,
    rate_per_bed: 50,
    beds: 10,
    monthly_charge: 500,
    terms: 'Test terms',
    accepted_at: null,
  };
  const fetch = vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/properties/my'))
      return reply(200, { data: [{ id: 7, name: 'PG', is_active: false, my_role: 'owner' }] });
    return reply(200, { data: init?.method === 'POST' ? {} : { agreement } });
  });
  vi.stubGlobal('fetch', fetch);
  useSession
    .getState()
    .signIn(
      { access: 'a', refresh: 'r' },
      { id: 1, full_name: 'Test', phone_number: '9000000001', role: 'owner' },
    );
  render(<App />);

  const accept = await screen.findByRole('button', { name: 'Accept' });
  expect(accept).toHaveProperty('disabled', true);
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(accept);

  await vi.waitFor(() =>
    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/properties\/7\/agreement\/accept$/),
      expect.objectContaining({ body: '{"agreement_id":3}' }),
    ),
  );
});

test('an owner with no property adds one in three steps', async () => {
  const fetch = vi.fn(async (_url: string, init?: RequestInit) =>
    reply(200, { data: init?.method === 'POST' ? { id: 9 } : [] }),
  );
  vi.stubGlobal('fetch', fetch);
  useSession
    .getState()
    .signIn(
      { access: 'a', refresh: 'r' },
      { id: 1, full_name: 'Test', phone_number: '9000000001', role: 'owner' },
    );
  render(<App />);
  const type = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

  fireEvent.click(await screen.findByRole('link', { name: 'Add property' }));
  click('Next');
  expect(screen.getByRole('alert')).toBeDefined();
  type('PG name', 'Test PG');
  click('Men');
  type('Contact phone number', '9000000001');
  click('Next');
  type('Address (building, street, area)', 'Test street');
  type('Pincode', '560001');
  click('Next');
  type('How many floors?', '2');
  type('How many rooms?', '5');
  type('How many beds?', '12');
  fireEvent.click(screen.getByRole('checkbox', { name: 'Wi-Fi' }));
  click('Save');

  await vi.waitFor(() => expect(fetch.mock.calls.some(([, i]) => i?.method === 'POST')).toBe(true));
  const [url, init] = fetch.mock.calls.find(([, i]) => i?.method === 'POST')!;
  expect(url).toMatch(/add\/property$/);
  expect(JSON.parse(init!.body as string)).toMatchObject({
    name: 'Test PG',
    property_type: 'men',
    beds: 12,
    amenities: ['Wi-Fi'],
  });
});

test('rooms show beds, protect occupied rooms and add a new one', async () => {
  const bed = (id: number, is_occupied: boolean) => ({
    id,
    bed_number: `Bed-${id}`,
    is_occupied,
    tenant_name: is_occupied ? 'Sample Tenant' : null,
  });
  const room = { id: 1, name: '101', capacity: 2, floor: 1, room_type: 'ac' };
  const fetch = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async (url) => {
    if (url.endsWith('/properties/my'))
      return reply(200, {
        data: [{ id: 7, name: 'PG', is_active: true, my_role: 'owner', floors: 2 }],
      });
    if (url.includes('/properties/rooms'))
      return reply(200, {
        data: { results: [{ ...room, beds: [bed(1, true), bed(2, false)] }], total_pages: 1 },
      });
    return reply(200, { data: {} });
  });
  vi.stubGlobal('fetch', fetch);
  window.history.pushState({}, '', '/rooms');
  useSession
    .getState()
    .signIn(
      { access: 'a', refresh: 'r' },
      { id: 1, full_name: 'Test', phone_number: '9000000001', role: 'owner' },
    );
  render(<App />);

  fireEvent.click(await screen.findByRole('button', { name: 'Room 101, 1 empty' }));
  expect(await screen.findByText('Someone stays here, so it cannot be deleted.')).toBeDefined();
  expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  fireEvent.click(screen.getByRole('button', { name: /Table/ }));
  expect(await screen.findByText('Sample Tenant')).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: /Floor view/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Add room' }));
  fireEvent.change(screen.getByLabelText('Room number or name'), { target: { value: '102' } });
  fireEvent.click(screen.getByRole('button', { name: '3' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));

  await vi.waitFor(() => {
    const call = fetch.mock.calls.find(([url]) => url.endsWith('/add/room'));
    expect(JSON.parse(call?.[1]?.body as string)).toEqual({
      name: '102',
      capacity: 3,
      floor: 1,
      room_type: 'nonac',
      property: 7,
    });
  });
  window.history.pushState({}, '', '/');
});

test('an empty bed starts adding a tenant, and notice can be started', async () => {
  const tenant = {
    id: 4,
    name: 'Old Tenant',
    phone_number: '9000000004',
    room_name: '101',
    bed_name: 'Bed-1',
    rent_amount: 7000,
    deposite_amount: 0,
    is_on_notice: false,
    move_out_date: null,
  };
  const fetch = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async (url) => {
    if (url.endsWith('/properties/my'))
      return reply(200, { data: [{ id: 7, name: 'PG', is_active: true, my_role: 'owner' }] });
    if (url.includes('/properties/users'))
      return reply(200, { data: { results: [tenant], total_pages: 1 } });
    if (url.endsWith('/7/rooms'))
      return reply(200, { data: [{ id: 1, name: '101', available_beds_count: 1 }] });
    if (url.endsWith('/room/1/beds'))
      return reply(200, { data: [{ id: 12, bed_number: 'Bed-2', is_occupied: false }] });
    return reply(200, { data: {} });
  });
  vi.stubGlobal('fetch', fetch);
  window.history.pushState({}, '', '/tenants?room=1&bed=12');
  useSession
    .getState()
    .signIn(
      { access: 'a', refresh: 'r' },
      { id: 1, full_name: 'Test', phone_number: '9000000001', role: 'owner' },
    );
  render(<App />);
  const type = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const sent = (path: string) =>
    JSON.parse(fetch.mock.calls.find(([url]) => url.endsWith(path))?.[1]?.body as string);

  await screen.findByRole('button', { name: 'Bed 2' });
  type('Full name', 'New Tenant');
  type('Phone number', '9000000005');
  type('Rent each month', '6500');
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await vi.waitFor(() =>
    expect(sent('/add/property/user')).toMatchObject({ room_id: 1, bed_id: 12, rent_amount: 6500 }),
  );

  fireEvent.click(await screen.findByRole('button', { name: /Old Tenant/ }));
  fireEvent.click(await screen.findByRole('button', { name: 'Start notice' }));
  fireEvent.click(screen.getByRole('button', { name: 'Yes' }));
  await vi.waitFor(() =>
    expect(sent('/notice-period')).toEqual({ property_id: 7, user_id: 4, action: 'start' }),
  );
  window.history.pushState({}, '', '/');
});

test('owner approves a payment and can remind an unpaid tenant', async () => {
  const payment = {
    id: 8,
    tenant_name: 'Sample Tenant',
    tenant_phone: '9000000004',
    room_name: '101',
    month: '2026-12-01',
    payment_amount: '7000.00',
    payment_mode: 'upi',
    payment_screenshot: 'javascript:alert(1)',
    approved_at: null,
  };
  const fetch = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async (url) => {
    if (url.endsWith('/properties/my'))
      return reply(200, { data: [{ id: 7, name: 'PG', is_active: true, my_role: 'owner' }] });
    return reply(200, { data: { results: [payment], total_pages: 1 } });
  });
  vi.stubGlobal('fetch', fetch);
  window.history.pushState({}, '', '/money');
  useSession
    .getState()
    .signIn(
      { access: 'a', refresh: 'r' },
      { id: 1, full_name: 'Test', phone_number: '9000000001', role: 'owner' },
    );
  render(<App />);

  fireEvent.click(await screen.findByRole('button', { name: /money received/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Yes' }));
  // A proof that is not a web address must never become a link.
  expect(screen.queryByRole('link', { name: 'See payment photo' })).toBeNull();
  await vi.waitFor(() => {
    const call = fetch.mock.calls.find(([url]) => url.endsWith('/payments/8/upi/action'));
    expect(JSON.parse(call?.[1]?.body as string)).toEqual({ action: 'approve', reason: '' });
  });

  fireEvent.click(screen.getByRole('button', { name: 'Not paid' }));
  const link = await screen.findByRole('link', { name: 'Remind on WhatsApp' });
  expect(link.getAttribute('href')).toContain('https://wa.me/919000000004?text=');
  window.history.pushState({}, '', '/');
});

test('the app is in English until another language is chosen in Settings', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => reply(200, { data: [] })),
  );
  window.history.pushState({}, '', '/settings');
  useSession
    .getState()
    .signIn(
      { access: 'a', refresh: 'r' },
      { id: 1, full_name: 'Test', phone_number: '9000000001', role: 'owner' },
    );
  render(<App />);

  await screen.findByRole('heading', { name: 'Settings' });
  for (const name of [/हिन्दी/, /తెలుగు/, /ಕನ್ನಡ/, /മലയാളം/, /தமிழ்/]) {
    expect(screen.getByRole('button', { name })).toBeDefined();
  }
  fireEvent.click(screen.getByRole('button', { name: /தமிழ்/ }));
  expect(await screen.findByRole('heading', { name: 'அமைப்புகள்' })).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: /English/ }));
  fireEvent.click(screen.getByRole('button', { name: /Dark/ }));
  expect(document.documentElement.dataset.theme).toBe('dark');
  fireEvent.click(screen.getByRole('button', { name: /^Light/ }));
  window.history.pushState({}, '', '/');
});

test('a tenant logs in to their own app and sees the rent to pay', async () => {
  const fetch = vi.fn(async (url: string) => {
    if (url.endsWith('/signin/check')) return reply(200, { data: {} });
    if (url.endsWith('/signin/password'))
      return reply(200, {
        data: {
          access: 'a',
          refresh: 'r',
          user: { id: 4, full_name: 'Test Tenant', phone_number: '9000000004', role: 'tenant' },
        },
      });
    if (url.endsWith('/properties/my'))
      return reply(200, { data: [{ id: 7, name: 'Test PG', is_active: true, my_role: 'tenant' }] });
    if (url.endsWith('/payments/me/todo'))
      return reply(200, {
        data: { id: 9, month: '2026-12-01', payment_amount: '7000.00', status: 'todo' },
      });
    return reply(200, { data: url.includes('history') ? { results: [] } : [] });
  });
  vi.stubGlobal('fetch', fetch);
  render(<App />);
  enterPhoneAndPassword();
  fireEvent.change(await screen.findByLabelText('Password'), { target: { value: 'x' } });
  fireEvent.click(screen.getByRole('button', { name: 'Login' }));

  expect(await screen.findByText('₹7,000')).toBeDefined();
  expect(screen.getByRole('button', { name: /Pay rent/ })).toBeDefined();
  // Owner pages are not part of the tenant app.
  expect(screen.queryByRole('link', { name: 'Rooms' })).toBeNull();
});

test('a manager sees no money totals, cannot add rooms and cannot approve', async () => {
  const summary = { pending_payment_approval: 2, available_beds: 3, tenant_on_notice: 1 };
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.endsWith('/properties/my'))
        return reply(200, { data: [{ id: 7, name: 'PG', is_active: true, my_role: 'manager' }] });
      if (url.endsWith('/summary')) return reply(200, { data: { property_summary: summary } });
      return reply(200, { data: { results: [], total_pages: 1 } });
    }),
  );
  useSession
    .getState()
    .signIn(
      { access: 'a', refresh: 'r' },
      { id: 2, full_name: 'Test Manager', phone_number: '9000000002', role: 'manager' },
    );
  render(<App />);

  expect(await screen.findByText('Empty beds')).toBeDefined();
  expect(screen.queryByText('Money received this month')).toBeNull();
  expect(screen.queryByRole('link', { name: /Add room/ })).toBeNull();
  fireEvent.click(screen.getByRole('link', { name: 'Money' }));
  expect(await screen.findByRole('button', { name: 'Not paid' })).toBeDefined();
  expect(screen.queryByRole('button', { name: 'To approve' })).toBeNull();
});

test('the property picker searches when there are many properties', async () => {
  const properties = Array.from({ length: 6 }, (_, i) => ({
    id: i + 1,
    name: `PG ${i + 1}`,
    city: i === 4 ? 'Mysuru' : 'Bengaluru',
    is_active: false,
    my_role: 'owner',
  }));
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      reply(200, { data: url.endsWith('/properties/my') ? properties : { agreement: null } }),
    ),
  );
  useSession
    .getState()
    .signIn(
      { access: 'a', refresh: 'r' },
      { id: 1, full_name: 'Test', phone_number: '9000000001', role: 'owner' },
    );
  render(<App />);

  fireEvent.click(await screen.findByRole('button', { name: 'Property: PG 1' }));
  fireEvent.change(screen.getByLabelText('Search by property, owner or phone'), {
    target: { value: 'mysuru' },
  });
  expect(screen.getAllByRole('option')).toHaveLength(1);
  fireEvent.click(screen.getByRole('option', { name: /PG 5/ }));
  expect(await screen.findByRole('button', { name: 'Property: PG 5' })).toBeDefined();
});

test('the owner adds a dish to the food menu and a bank account', async () => {
  const fetch = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async (url) => {
    if (url.endsWith('/properties/my'))
      return reply(200, { data: [{ id: 7, name: 'PG', is_active: true, my_role: 'owner' }] });
    return reply(200, { data: [] });
  });
  vi.stubGlobal('fetch', fetch);
  window.history.pushState({}, '', '/food');
  useSession
    .getState()
    .signIn(
      { access: 'a', refresh: 'r' },
      { id: 1, full_name: 'Test', phone_number: '9000000001', role: 'owner' },
    );
  render(<App />);
  const sent = (path: string) =>
    JSON.parse(fetch.mock.calls.find(([url]) => url.endsWith(path))?.[1]?.body as string);

  const input = await screen.findByLabelText('Add dish: Lunch');
  fireEvent.change(input, { target: { value: 'Dal rice' } });
  fireEvent.submit(input);
  await vi.waitFor(() =>
    expect(sent('/add/food-menu')).toMatchObject({
      property: 7,
      food_name: 'Dal rice',
      food_type: 'veg',
      meal_type: 'lunch',
    }),
  );

  fireEvent.click(screen.getByRole('link', { name: 'More' }));
  fireEvent.click(await screen.findByRole('link', { name: /Bank details/ }));
  fireEvent.click((await screen.findAllByRole('button', { name: 'Add bank account' }))[0]!);
  const type = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  type('Account holder name', 'Test Owner');
  type('Bank name', 'Test Bank');
  type('Account number', '123456789012');
  type('Account number again', '123456789011');
  type('IFSC code', 'SBIN0001234');
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  expect(screen.getByRole('alert').textContent).toContain('not the same');
  type('Account number again', '123456789012');
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await vi.waitFor(() =>
    expect(sent('/add/bank-details')).toMatchObject({
      property: 7,
      account_number: '123456789012',
      ifsc_code: 'SBIN0001234',
      is_primary: true,
    }),
  );
  window.history.pushState({}, '', '/');
});

test('a wrong phone number is caught before calling the server', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Login with password' }));
  expect(screen.getByRole('alert').textContent).toBe('Enter a 10 digit phone number');
});

test('an unknown account is explained in plain words', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(400, { message: 'User not found' })));
  render(<App />);
  enterPhoneAndPassword();
  expect((await screen.findByRole('alert')).textContent).toBe('No account found for this number.');
});
