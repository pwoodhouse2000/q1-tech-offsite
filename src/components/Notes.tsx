import { useEffect, useState, useRef } from 'react';
import {
  StickyNote,
  Plus,
  X,
  Globe,
  Lock,
  Edit2,
  Trash2,
  Search,
  Save,
} from 'lucide-react';
import { api } from '../api';
import { useUser } from '../App';
import type { Note } from '../types';

export default function Notes() {
  const { user } = useUser();
  const [notes, setNotes] = useState<Note[]>([]);
  const [tab, setTab] = useState<'shared' | 'mine'>('shared');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadNotes = async () => {
    try {
      let data: Note[];
      if (tab === 'shared') {
        data = await api.getNotes({ shared: true });
      } else {
        data = await api.getNotes({ user_id: user.id });
      }
      setNotes(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    setLoading(true);
    loadNotes();
  }, [tab]);

  const handleDelete = async (id: number) => {
    if (confirm('Delete this note?')) {
      await api.deleteNote(id);
      await loadNotes();
    }
  };

  const filtered = notes.filter(
    (n) =>
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.content.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <StickyNote className="w-7 h-7 text-brand-600" />
            Notes
          </h1>
          <p className="text-gray-500 mt-1">Share ideas and keep personal notes</p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          New Note
        </button>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6">
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => setTab('shared')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              tab === 'shared' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            Shared Notes
          </button>
          <button
            onClick={() => setTab('mine')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              tab === 'mine' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            My Notes
          </button>
        </div>
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes..."
            className="input pl-9"
          />
        </div>
      </div>

      {/* Notes Grid */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-600 border-t-transparent mx-auto" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <StickyNote className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {search ? 'No matching notes' : `No ${tab === 'shared' ? 'shared' : 'personal'} notes yet`}
          </h3>
          <p className="text-gray-500 mb-4">
            {tab === 'shared' ? 'Share your first note with the team' : 'Start capturing your thoughts'}
          </p>
          <button
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
            className="btn-primary"
          >
            <Plus className="w-4 h-4" />
            New Note
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((note) => (
            <div key={note.id} className="card-hover p-5 flex flex-col animate-fadeIn group">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  {note.is_shared ? (
                    <Globe className="w-3.5 h-3.5 text-blue-500" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-gray-400" />
                  )}
                  <h3 className="font-semibold text-gray-900 line-clamp-1">{note.title}</h3>
                </div>
                {note.author_id === user.id && (
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => {
                        setEditing(note);
                        setShowForm(true);
                      }}
                      className="p-1 text-gray-400 hover:text-brand-600 rounded hover:bg-brand-50"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(note.id)}
                      className="p-1 text-gray-400 hover:text-red-500 rounded hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
              <p className="text-sm text-gray-600 flex-1 line-clamp-4 whitespace-pre-wrap">
                {note.content || 'Empty note'}
              </p>
              {note.tags && (
                <div className="flex flex-wrap gap-1 mt-3">
                  {note.tags.split(',').filter(Boolean).map((tag) => (
                    <span key={tag} className="badge-brand text-[10px]">
                      {tag.trim()}
                    </span>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
                <div
                  className="w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-bold"
                  style={{ backgroundColor: note.avatar_color }}
                >
                  {note.author_name.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs text-gray-500">{note.author_name}</span>
                <span className="text-xs text-gray-400 ml-auto">
                  {new Date(note.updated_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      {showForm && (
        <NoteFormModal
          userId={user.id}
          editing={editing}
          defaultShared={tab === 'shared'}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
          onSaved={loadNotes}
        />
      )}
    </div>
  );
}

function NoteFormModal({
  userId,
  editing,
  defaultShared,
  onClose,
  onSaved,
}: {
  userId: number;
  editing: Note | null;
  defaultShared: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(editing?.title || '');
  const [content, setContent] = useState(editing?.content || '');
  const [isShared, setIsShared] = useState(editing ? !!editing.is_shared : defaultShared);
  const [tags, setTags] = useState(editing?.tags || '');
  const [saving, setSaving] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.max(200, textareaRef.current.scrollHeight) + 'px';
    }
  }, [content]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const data = {
        title: title.trim(),
        content,
        is_shared: isShared,
        tags: tags.trim(),
        author_id: userId,
      };
      if (editing) {
        await api.updateNote(editing.id, data);
      } else {
        await api.createNote(data);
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
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-fadeIn">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">
            {editing ? 'Edit Note' : 'New Note'}
          </h2>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Note title..."
              className="w-full text-xl font-semibold border-0 border-b border-gray-200 pb-2 focus:outline-none focus:border-brand-500 placeholder:text-gray-300 transition-colors"
              autoFocus
            />
          </div>

          <div>
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your note here..."
              className="textarea min-h-[200px]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tags (comma-separated)</label>
            <input
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="e.g. planning, ideas, logistics"
              className="input"
            />
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={isShared}
                onChange={() => setIsShared(true)}
                name="visibility"
                className="text-brand-600 focus:ring-brand-500"
              />
              <Globe className="w-4 h-4 text-blue-500" />
              <span className="text-sm text-gray-700">Shared with team</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={!isShared}
                onChange={() => setIsShared(false)}
                name="visibility"
                className="text-brand-600 focus:ring-brand-500"
              />
              <Lock className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-700">Private to me</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={!title.trim() || saving} className="btn-primary">
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : editing ? 'Update Note' : 'Save Note'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
