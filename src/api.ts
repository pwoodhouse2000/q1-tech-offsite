const BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

export const api = {
  // Users
  login: (name: string) => request<any>('/users', { method: 'POST', body: JSON.stringify({ name }) }),
  getUsers: () => request<any[]>('/users'),

  // Polls
  getPolls: (category?: string) => request<any[]>(`/polls${category ? `?category=${category}` : ''}`),
  createPoll: (data: any) => request<any>('/polls', { method: 'POST', body: JSON.stringify(data) }),
  vote: (pollId: number, option_id: number, user_id: number) =>
    request<any>(`/polls/${pollId}/vote`, { method: 'POST', body: JSON.stringify({ option_id, user_id }) }),
  deletePoll: (pollId: number) => request<any>(`/polls/${pollId}`, { method: 'DELETE' }),

  // Agenda
  getAgenda: () => request<any[]>('/agenda'),
  createAgendaItem: (data: any) => request<any>('/agenda', { method: 'POST', body: JSON.stringify(data) }),
  updateAgendaItem: (id: number, data: any) => request<any>(`/agenda/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAgendaItem: (id: number) => request<any>(`/agenda/${id}`, { method: 'DELETE' }),

  // Notes
  getNotes: (params?: { user_id?: number; shared?: boolean }) => {
    const query = new URLSearchParams();
    if (params?.user_id) query.set('user_id', String(params.user_id));
    if (params?.shared) query.set('shared', '1');
    return request<any[]>(`/notes?${query.toString()}`);
  },
  createNote: (data: any) => request<any>('/notes', { method: 'POST', body: JSON.stringify(data) }),
  updateNote: (id: number, data: any) => request<any>(`/notes/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteNote: (id: number) => request<any>(`/notes/${id}`, { method: 'DELETE' }),

  // Action Items
  getActions: () => request<any[]>('/actions'),
  createAction: (data: any) => request<any>('/actions', { method: 'POST', body: JSON.stringify(data) }),
  updateAction: (id: number, data: any) => request<any>(`/actions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAction: (id: number) => request<any>(`/actions/${id}`, { method: 'DELETE' }),

  // Announcements
  getAnnouncements: () => request<any[]>('/announcements'),
  createAnnouncement: (data: any) => request<any>('/announcements', { method: 'POST', body: JSON.stringify(data) }),
  deleteAnnouncement: (id: number) => request<any>(`/announcements/${id}`, { method: 'DELETE' }),

  // Stats
  getStats: () => request<any>('/stats'),
};
