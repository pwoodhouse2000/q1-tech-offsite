import { useEffect, useState } from 'react';
import {
  CheckSquare,
  Plus,
  X,
  Circle,
  Clock,
  CheckCircle2,
  Trash2,
  AlertTriangle,
  ArrowUp,
  Minus,
  ArrowDown,
} from 'lucide-react';
import { api } from '../api';
import { useUser } from '../App';
import type { ActionItem } from '../types';

const STATUS_CONFIG = {
  pending: { label: 'To Do', icon: Circle, color: 'text-gray-500', bg: 'bg-gray-100' },
  in_progress: { label: 'In Progress', icon: Clock, color: 'text-blue-500', bg: 'bg-blue-100' },
  done: { label: 'Done', icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-100' },
};

const PRIORITY_CONFIG = {
  high: { label: 'High', icon: ArrowUp, color: 'text-red-600', bg: 'bg-red-50' },
  medium: { label: 'Medium', icon: Minus, color: 'text-amber-600', bg: 'bg-amber-50' },
  low: { label: 'Low', icon: ArrowDown, color: 'text-blue-600', bg: 'bg-blue-50' },
};

export default function ActionItems() {
  const { user, users } = useUser();
  const [items, setItems] = useState<ActionItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'mine'>('all');
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadItems = async () => {
    try {
      const data = await api.getActions();
      setItems(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handleStatusChange = async (item: ActionItem, newStatus: ActionItem['status']) => {
    await api.updateAction(item.id, { ...item, status: newStatus });
    await loadItems();
  };

  const handleDelete = async (id: number) => {
    if (confirm('Delete this action item?')) {
      await api.deleteAction(id);
      await loadItems();
    }
  };

  const filtered = filter === 'mine'
    ? items.filter((i) => i.assignee_id === user.id || i.created_by === user.id)
    : items;

  const pending = filtered.filter((i) => i.status === 'pending');
  const inProgress = filtered.filter((i) => i.status === 'in_progress');
  const done = filtered.filter((i) => i.status === 'done');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <CheckSquare className="w-7 h-7 text-brand-600" />
            Action Items
          </h1>
          <p className="text-gray-500 mt-1">Track tasks, decisions, and follow-ups</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                filter === 'all' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('mine')}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                filter === 'mine' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'
              }`}
            >
              Mine
            </button>
          </div>
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus className="w-4 h-4" />
            Add Item
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-600 border-t-transparent mx-auto" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <CheckSquare className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No action items yet</h3>
          <p className="text-gray-500 mb-4">Start tracking tasks and decisions</p>
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus className="w-4 h-4" />
            Add Item
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          <StatusColumn
            title="To Do"
            items={pending}
            status="pending"
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
            userId={user.id}
          />
          <StatusColumn
            title="In Progress"
            items={inProgress}
            status="in_progress"
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
            userId={user.id}
          />
          <StatusColumn
            title="Done"
            items={done}
            status="done"
            onStatusChange={handleStatusChange}
            onDelete={handleDelete}
            userId={user.id}
          />
        </div>
      )}

      {showForm && (
        <ActionFormModal
          userId={user.id}
          users={users}
          onClose={() => setShowForm(false)}
          onSaved={loadItems}
        />
      )}
    </div>
  );
}

function StatusColumn({
  title,
  items,
  status,
  onStatusChange,
  onDelete,
  userId,
}: {
  title: string;
  items: ActionItem[];
  status: string;
  onStatusChange: (item: ActionItem, status: ActionItem['status']) => void;
  onDelete: (id: number) => void;
  userId: number;
}) {
  const config = STATUS_CONFIG[status as keyof typeof STATUS_CONFIG];
  const Icon = config.icon;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <Icon className={`w-5 h-5 ${config.color}`} />
        <h2 className="font-semibold text-gray-900">{title}</h2>
        <span className="badge bg-gray-100 text-gray-600">{items.length}</span>
      </div>
      {items.map((item) => {
        const pConfig = PRIORITY_CONFIG[item.priority];
        const PIcon = pConfig.icon;

        return (
          <div key={item.id} className="card p-4 animate-fadeIn group">
            <div className="flex items-start justify-between mb-2">
              <h3 className="font-medium text-gray-900 flex-1">{item.title}</h3>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => onDelete(item.id)}
                  className="p-1 text-gray-400 hover:text-red-500 rounded hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            {item.description && (
              <p className="text-sm text-gray-500 mb-3">{item.description}</p>
            )}
            <div className="flex items-center gap-2 flex-wrap mb-3">
              <span className={`badge ${pConfig.bg} ${pConfig.color}`}>
                <PIcon className="w-3 h-3 mr-0.5" />
                {pConfig.label}
              </span>
              {item.due_date && (
                <span className="badge bg-gray-100 text-gray-600">
                  Due: {new Date(item.due_date).toLocaleDateString()}
                </span>
              )}
            </div>
            {item.assignee_name && (
              <div className="flex items-center gap-1.5 mb-3">
                <div
                  className="w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-bold"
                  style={{ backgroundColor: item.assignee_color || '#6366f1' }}
                >
                  {item.assignee_name.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs text-gray-500">{item.assignee_name}</span>
              </div>
            )}
            {/* Status buttons */}
            <div className="flex gap-1.5">
              {status !== 'pending' && (
                <button
                  onClick={() => onStatusChange(item, 'pending')}
                  className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
                >
                  To Do
                </button>
              )}
              {status !== 'in_progress' && (
                <button
                  onClick={() => onStatusChange(item, 'in_progress')}
                  className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-600 hover:bg-blue-200 transition-colors"
                >
                  In Progress
                </button>
              )}
              {status !== 'done' && (
                <button
                  onClick={() => onStatusChange(item, 'done')}
                  className="text-xs px-2 py-1 rounded bg-emerald-100 text-emerald-600 hover:bg-emerald-200 transition-colors"
                >
                  Done
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ActionFormModal({
  userId,
  users,
  onClose,
  onSaved,
}: {
  userId: number;
  users: any[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeId, setAssigneeId] = useState<string>('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [dueDate, setDueDate] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await api.createAction({
        title: title.trim(),
        description: description.trim(),
        assignee_id: assigneeId ? parseInt(assigneeId) : null,
        priority,
        due_date: dueDate || null,
        created_by: userId,
      });
      onSaved();
      onClose();
    } catch (err) {
      console.error(err);
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg animate-fadeIn">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">New Action Item</h2>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs to be done?" className="input" autoFocus />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Details..." className="textarea" rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Assignee</label>
              <select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className="select">
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value as any)} className="select">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="input" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={!title.trim() || saving} className="btn-primary">
              {saving ? 'Creating...' : 'Create Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
