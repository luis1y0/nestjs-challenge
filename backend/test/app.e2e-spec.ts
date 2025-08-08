import { INestApplication } from '@nestjs/common';
import { UserRole } from 'src/users/user.entity';
import { App } from 'supertest/types';
// test/e2e.real.http.spec.ts
/* eslint-disable @typescript-eslint/no-explicit-any */

const baseUrl = process.env.E2E_BASE_URL || 'http://localhost:3000';

function unique(str = 'test') {
  return `${str}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function fetchJson<T = any>(
  url: string,
  init?: RequestInit,
): Promise<{ status: number; data: T }> {
  const res = await fetch(url, init);
  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = (isJson ? await res.json() : (await res.text())) as T;
  return { status: res.status, data };
}

describe('E2E (real HTTP)', () => {
  const createdTaskIds: number[] = [];

  // Helpers
  async function createUser(name: string, email: string, role: 'miembro' | 'administrador' = 'miembro') {
    const payload = { name, email, role };
    const { status, data } = await fetchJson<{ id: number }>(`${baseUrl}/users`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    expect([201, 200]).toContain(status);
    expect((data as any).id).toEqual(expect.any(Number));
    return data as any;
  }

  async function createTask(title: string, userIds: number[], opts?: { description?: string; status?: 'activa' | 'terminada' }) {
    const payload = {
      title,
      description: opts?.description ?? null,
      status: opts?.status ?? 'activa',
      userIds,
    };
    const { status, data } = await fetchJson<{ id: number }>(`${baseUrl}/tasks`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    expect([201, 200]).toContain(status);
    expect((data as any).id).toEqual(expect.any(Number));
    createdTaskIds.push((data as any).id);
    return data as any;
  }

  async function updateTask(id: number, body: any) {
    const { status, data } = await fetchJson(`${baseUrl}/tasks/${id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    expect([200]).toContain(status);
    return data as any;
  }

  async function listTasks(query?: Record<string, string | number | boolean>) {
    const q = query
      ? '?' +
        Object.entries(query)
          .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
          .join('&')
      : '';
    const { status, data } = await fetchJson(`${baseUrl}/tasks${q}`);
    expect(status).toBe(200);
    expect(Array.isArray((data as any).items) || Array.isArray(data)).toBe(true);
    return data as any;
  }

  async function listUsers(query?: Record<string, string>) {
    const q = query
      ? '?' +
        Object.entries(query)
          .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
          .join('&')
      : '';
    const { status, data } = await fetchJson(`${baseUrl}/users${q}`);
    expect(status).toBe(200);
    expect(Array.isArray(data)).toBe(true);
    return data as any[];
  }

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  afterAll(async () => {
    for (const id of createdTaskIds) {
      await fetch(`${baseUrl}/tasks/${id}`, { method: 'DELETE' }).catch(() => null);
    }
  });

  it('root OK', async () => {
    const res = await fetch(`${baseUrl}/`);
    expect(res.status).toBe(200);
  });

  it('seed: crea usuarios y tareas, valida listados, filtros y analytics', async () => {
    const u1 = await createUser('Luis ' + unique('A'), `${unique('luisA')}@mail.com`, 'miembro');
    const u2 = await createUser('Ana ' + unique('B'), `${unique('anaB')}@mail.com`, 'administrador');

    const t1 = await createTask('Setup repo ' + unique('t1'), [u1.id, u2.id], { description: 'Init', status: 'activa' });
    const t2 = await createTask('Implement feature ' + unique('t2'), [u1.id], { description: 'Feat', status: 'activa' });

    await sleep(1500);

    const listA = await listTasks({ page: 1, pageSize: 10 });
    const itemsA = Array.isArray(listA.items) ? listA.items : listA; // tolera ambas formas
    expect(itemsA.length).toBeGreaterThan(0);
    expect(itemsA[0]).toHaveProperty('cost');
    expect(typeof itemsA[0].cost).toBe('number');
    const byU1 = await listTasks({ assignedUserId: u1.id });
    const itemsU1 = Array.isArray(byU1.items) ? byU1.items : byU1;
    expect(itemsU1.every((t: any) => (t.assignees || []).some((u: any) => u.id === u1.id))).toBe(true);

    const byTitle = await listTasks({ title: 'Setup repo' });
    const itemsTitle = Array.isArray(byTitle.items) ? byTitle.items : byTitle;
    expect(itemsTitle.some((t: any) => String(t.title).toLowerCase().includes('setup'))).toBe(true);

    const byEmail = await listTasks({ userEmail: u2.email });
    const itemsEmail = Array.isArray(byEmail.items) ? byEmail.items : byEmail;
    expect(itemsEmail.every((t: any) => (t.assignees || []).some((u: any) => u.email === u2.email))).toBe(true);

    const listBefore = await listTasks({ title: t2.title });
    const taskBefore = (Array.isArray(listBefore.items) ? listBefore.items : listBefore)[0];
    expect(taskBefore.status).toBe('activa');
    const cost1 = taskBefore.cost;
    await sleep(1200);
    const listAfter = await listTasks({ title: t2.title });
    const taskAfter = (Array.isArray(listAfter.items) ? listAfter.items : listAfter)[0];
    const cost2 = taskAfter.cost;
    expect(cost2).toBeGreaterThanOrEqual(cost1);

    const updated = await updateTask(t2.id, { status: 'terminada' });
    expect(updated.status).toBe('terminada');
    const costDone1 = updated.cost ?? (await (async () => {
      const la = await listTasks({ title: t2.title });
      return (Array.isArray(la.items) ? la.items : la)[0].cost;
    })());
    await sleep(1100);
    const la2 = await listTasks({ title: t2.title });
    const afterDone = (Array.isArray(la2.items) ? la2.items : la2)[0];
    const costDone2 = afterDone.cost;
    expect(Math.abs(costDone2 - costDone1)).toBeLessThan(0.01);

    const users = await listUsers();
    expect(users.length).toBeGreaterThan(0);

    const usersByName = await listUsers({ name: 'Luis' });
    expect(Array.isArray(usersByName)).toBe(true);

    const usersByEmail = await listUsers({ email: u1.email });
    expect(usersByEmail.some((u: any) => u.email === u1.email)).toBe(true);

    const usersByRole = await listUsers({ role: 'miembro' });
    expect(usersByRole.every((u: any) => u.role === 'miembro')).toBe(true);

    const { status: sA, data: analytics } = await fetchJson(`${baseUrl}/tasks/analytics/summary`);
    expect(sA).toBe(200);
    expect(analytics).toHaveProperty('byStatus');
    expect(Array.isArray(analytics.byStatus)).toBe(true);
    expect(analytics).toHaveProperty('topUsers');
  });

  it('POST /users -> crea usuario con email único', async () => {
    const payload = { name: 'Temp ' + unique('u'), email: `${unique('u')}@mail.com`, role: 'miembro' };
    const { status, data } = await fetchJson(`${baseUrl}/users`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    expect([201, 200]).toContain(status);
    expect((data as any).id).toEqual(expect.any(Number));
  });

  it('POST /tasks -> crea tarea con múltiples asignados', async () => {
    const uA = await createUser('User A ' + unique(), `${unique('ua')}@mail.com`);
    const uB = await createUser('User B ' + unique(), `${unique('ub')}@mail.com`);
    const t = await createTask('Multi ' + unique('task'), [uA.id, uB.id], { description: 'multi', status: 'activa' });
    expect(t.id).toEqual(expect.any(Number));

    const list = await listTasks({ title: 'Multi' });
    const items = Array.isArray(list.items) ? list.items : list;
    const found = items.find((x: any) => x.id === t.id);
    expect(found).toBeTruthy();
    expect((found.assignees || []).map((x: any) => x.id).sort()).toEqual([uA.id, uB.id].sort());
  });
});
