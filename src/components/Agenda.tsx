import { useEffect, useState } from 'react';
import {
  Calendar,
  Plus,
  X,
  Clock,
  User,
  Edit2,
  Trash2,
  Coffee,
  Presentation,
  MessageSquare,
  Utensils,
  PartyPopper,
  Briefcase,
} from 'lucide-react';
import { api } from '../api';
import type { AgendaItem } from '../types';

const CATEGORY_CONFIG: Record<string, { icon: any; color: string; bg: string }> = {
  session: { icon: Presentation, color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' },
  workshop: { icon: Briefcase, color: 'text-purple-600', bg: 'bg-purple-50 border-purple-200' },
  discussion: { icon: MessageSquare, color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' },
  break: { icon: Coffee, color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200' },
  meal: { icon: Utensils, color: 'text-orange-600', bg: 'bg-orange-50 border-orange-200' },
  social: { icon: PartyPopper, color: 'text-pink-600', bg: 'bg-pink-50 border-pink-200' },
};

export default function Agenda() {
  const [items, setItems] = useState<AgendaItem[]>([]);
  const [activeDay, setActiveDay] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<AgendaItem | null>(null);
  const [loading, setLoading] = useState(true);

  const loadItems = async () => {
    try {
      const data = await api.getAgenda();
      setItems(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadItems();
  }, []);

  const days = [...new Set(items.map((i) => i.day))].sort();
  if (days.length === 0) days.push(1);
  const dayItems = items.filter((i) => i.day === activeDay);

  const handleDelete = async (id: number) => {
    if (confirm('Remove this agenda item?')) {
      await api.deleteAgendaItem(id);
      await loadItems();
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Calendar className="w-7 h-7 text-brand-600" />
            Agenda
          </h1>
          <p className="text-gray-500 mt-1">The full schedule for the offsite</p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          Add Item
        </button>
      </div>

      {/* Day Tabs */}
      <div className="flex items-center gap-2 mb-6">
        {days.map((day) => (
          <button
            key={day}
            onClick={() => setActiveDay(day)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeDay === day
                ? 'bg-brand-600 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            Day {day}
          </button>
        ))}
        <button
          onClick={() => {
            const newDay = Math.max(...days) + 1;
            setActiveDay(newDay);
          }}
          className="px-3 py-2 rounded-lg text-sm font-medium text-gray-400 border border-dashed border-gray-300 hover:border-gray-400 hover:text-gray-500 transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Timeline */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-600 border-t-transparent mx-auto" />
        </div>
      ) : dayItems.length === 0 ? (
        <div className="card p-12 text-center">
          <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No items for Day {activeDay}</h3>
          <p className="text-gray-500 mb-4">Add the first agenda item to get started</p>
          <button
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" />
            Add Item
          </button>
        </div>
      ) : (
        <div className="relative">
          {/* Timeline line */}
          <div className="absolute left-6 top-0 bottom-0 w-px bg-gray-200" />

          <div className="space-y-4">
            {dayItems.map((item, idx) => {
              const config = CATEGORY_CONFIG[item.category] || CATEGORY_CONFIG.session;
              const Icon = config.icon;

              return (
                <div key={item.id} className="relative flex gap-4 animate-fadeIn" style={{ animationDelay: `${idx * 50}ms` }}>
                  {/* Timeline dot */}
                  <div className={`relative z-10 flex items-center justify-center w-12 h-12 rounded-xl border ${config.bg} flex-shrink-0`}>
                    <Icon className={`w-5 h-5 ${config.color}`} />
                  </div>

                  {/* Card */}
                  <div className="flex-1 card p-4 group">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          {item.start_time && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500">
                              <Clock className="w-3 h-3" />
                              {item.start_time}
                              {item.end_time && ` – ${item.end_time}`}
                            </span>
                          )}
                          <span className={`badge ${config.bg} ${config.color} border`}>
                            {item.category}
                          </span>
                        </div>
                        <h3 className="font-semibold text-gray-900">{item.title}</h3>
                        {item.description && (
                          <p className="text-sm text-gray-500 mt-1">{item.description}</p>
                        )}
                        {item.speaker && (
                          <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
                            <User className="w-3.5 h-3.5" />
                            {item.speaker}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => {
                            setEditing(item);
                            setShowForm(true);
                          }}
                          className="p-1.5 text-gray-400 hover:text-brand-600 rounded-lg hover:bg-brand-50"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      {showForm && (
        <AgendaFormModal
          day={activeDay}
          editing={editing}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
          onSaved={loadItems}
        />
      )}
    </div>
  );
}

function AgendaFormModal({
  day,
  editing,
  onClose,
  onSaved,
}: {
  day: number;
  editing: AgendaItem | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(editing?.title || '');
  const [description, setDescription] = useState(editing?.description || '');
  const [speaker, setSpeaker] = useState(editing?.speaker || '');
  const [startTime, setStartTime] = useState(editing?.start_time || '');
  const [endTime, setEndTime] = useState(editing?.end_time || '');
  const [category, setCategory] = useState(editing?.category || 'session');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const data = {
        title: title.trim(),
        description: description.trim(),
        speaker: speaker.trim(),
        start_time: startTime,
        end_time: endTime,
        day,
        category,
      };
      if (editing) {
        await api.updateAgendaItem(editing.id, { ...data, order_index: editing.order_index });
      } else {
        await api.createAgendaItem(data);
      }
      onSaved();
      onClose();
    } catch (err) {
      console.error(err);
    }
    setSaving(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-fadeIn">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">
            {editing ? 'Edit Agenda Item' : 'Add Agenda Item'}
          </h2>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
            <div className="flex flex-wrap gap-2">
              {Object.entries(CATEGORY_CONFIG).map(([key, config]) => {
                const Icon = config.icon;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCategory(key)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 text-sm font-medium transition-all ${
                      category === key
                        ? 'border-brand-500 bg-brand-50 text-brand-700'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {key}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Session title..." className="input" autoFocus />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Brief description..." className="textarea" rows={2} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Speaker / Lead</label>
            <input type="text" value={speaker} onChange={(e) => setSpeaker(e.target.value)} placeholder="Who's presenting?" className="input" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
              <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
              <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="input" />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={!title.trim() || saving} className="btn-primary">
              {saving ? 'Saving...' : editing ? 'Update' : 'Add to Agenda'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
