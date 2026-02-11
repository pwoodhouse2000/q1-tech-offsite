import { useEffect, useState } from 'react';
import { Megaphone, Plus, X, Pin, Trash2 } from 'lucide-react';
import { api } from '../api';
import { useUser } from '../App';
import type { Announcement } from '../types';
import { formatDistanceToNow } from 'date-fns';

export default function Announcements() {
  const { user } = useUser();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadAnnouncements = async () => {
    try {
      const data = await api.getAnnouncements();
      setAnnouncements(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const handleDelete = async (id: number) => {
    if (confirm('Delete this announcement?')) {
      await api.deleteAnnouncement(id);
      await loadAnnouncements();
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Megaphone className="w-7 h-7 text-brand-600" />
            Announcements
          </h1>
          <p className="text-gray-500 mt-1">Important updates for the team</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus className="w-4 h-4" />
          Post Announcement
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-600 border-t-transparent mx-auto" />
        </div>
      ) : announcements.length === 0 ? (
        <div className="card p-12 text-center">
          <Megaphone className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No announcements yet</h3>
          <p className="text-gray-500 mb-4">Post the first announcement to keep everyone informed</p>
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus className="w-4 h-4" />
            Post Announcement
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((a) => (
            <div
              key={a.id}
              className={`card p-6 animate-fadeIn ${a.pinned ? 'ring-2 ring-amber-300 bg-amber-50/30' : ''}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    {a.pinned ? (
                      <Pin className="w-4 h-4 text-amber-500 fill-amber-500" />
                    ) : null}
                    <h3 className="text-lg font-semibold text-gray-900">{a.title}</h3>
                  </div>
                  <p className="text-gray-600 whitespace-pre-wrap">{a.content}</p>
                  <div className="flex items-center gap-2 mt-4">
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold"
                      style={{ backgroundColor: a.avatar_color }}
                    >
                      {a.author_name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm text-gray-500">{a.author_name}</span>
                    <span className="text-sm text-gray-400">·</span>
                    <span className="text-sm text-gray-400">
                      {formatDistanceToNow(new Date(a.created_at), { addSuffix: true })}
                    </span>
                  </div>
                </div>
                {a.author_id === user.id && (
                  <button
                    onClick={() => handleDelete(a.id)}
                    className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showForm && (
        <AnnouncementFormModal
          userId={user.id}
          onClose={() => setShowForm(false)}
          onSaved={loadAnnouncements}
        />
      )}
    </div>
  );
}

function AnnouncementFormModal({
  userId,
  onClose,
  onSaved,
}: {
  userId: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      await api.createAnnouncement({
        title: title.trim(),
        content: content.trim(),
        author_id: userId,
        pinned,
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
          <h2 className="text-lg font-semibold text-gray-900">Post Announcement</h2>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Announcement title..."
              className="input"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What does the team need to know?"
              className="textarea"
              rows={4}
            />
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={pinned}
              onChange={(e) => setPinned(e.target.checked)}
              className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
            />
            <Pin className="w-4 h-4 text-amber-500" />
            <span className="text-sm text-gray-700">Pin this announcement</span>
          </label>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button
              type="submit"
              disabled={!title.trim() || !content.trim() || saving}
              className="btn-primary"
            >
              {saving ? 'Posting...' : 'Post Announcement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
