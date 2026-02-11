import { useEffect, useState } from 'react';
import {
  BarChart3,
  Plus,
  X,
  Calendar,
  ListChecks,
  UserPlus,
  HelpCircle,
  Trash2,
  Check,
} from 'lucide-react';
import { api } from '../api';
import { useUser } from '../App';
import type { Poll } from '../types';

const CATEGORIES = [
  { value: 'date', label: 'When should we have it', icon: Calendar, color: 'text-blue-600 bg-blue-50' },
  { value: 'agenda', label: 'Agenda Topics', icon: ListChecks, color: 'text-purple-600 bg-purple-50' },
  { value: 'guest', label: 'Q&A Session Guests', icon: UserPlus, color: 'text-emerald-600 bg-emerald-50' },
  { value: 'other', label: 'Other', icon: HelpCircle, color: 'text-gray-600 bg-gray-50' },
];

export default function Polls() {
  const { user } = useUser();
  const [polls, setPolls] = useState<Poll[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadPolls = async () => {
    try {
      const data = await api.getPolls(filter === 'all' ? undefined : filter);
      setPolls(data);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    loadPolls();
  }, [filter]);

  const handleVote = async (pollId: number, optionId: number) => {
    await api.vote(pollId, optionId, user.id);
    await loadPolls();
  };

  const handleDelete = async (pollId: number) => {
    if (confirm('Delete this poll?')) {
      await api.deletePoll(pollId);
      await loadPolls();
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 className="w-7 h-7 text-brand-600" />
            Polls
          </h1>
          <p className="text-gray-500 mt-1">Vote and help shape the offsite</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus className="w-4 h-4" />
          Create Poll
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            filter === 'all' ? 'bg-brand-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
          }`}
        >
          All
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            onClick={() => setFilter(cat.value)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
              filter === cat.value
                ? 'bg-brand-600 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            <cat.icon className="w-3.5 h-3.5" />
            {cat.label}
          </button>
        ))}
      </div>

      {/* Polls List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-600 border-t-transparent mx-auto" />
        </div>
      ) : polls.length === 0 ? (
        <div className="card p-12 text-center">
          <BarChart3 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No polls yet</h3>
          <p className="text-gray-500 mb-4">Create the first poll to get started</p>
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            <Plus className="w-4 h-4" />
            Create Poll
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {polls.map((poll) => (
            <PollCard
              key={poll.id}
              poll={poll}
              userId={user.id}
              onVote={handleVote}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreate && (
        <CreatePollModal
          userId={user.id}
          onClose={() => setShowCreate(false)}
          onCreated={loadPolls}
        />
      )}
    </div>
  );
}

function PollCard({
  poll,
  userId,
  onVote,
  onDelete,
}: {
  poll: Poll;
  userId: number;
  onVote: (pollId: number, optionId: number) => void;
  onDelete: (pollId: number) => void;
}) {
  const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes.length, 0);
  const cat = CATEGORIES.find((c) => c.value === poll.category);

  return (
    <div className="card p-6 animate-fadeIn">
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            {cat && (
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${cat.color}`}>
                <cat.icon className="w-3 h-3" />
                {cat.label}
              </span>
            )}
          </div>
          <h3 className="text-lg font-semibold text-gray-900">{poll.title}</h3>
          {poll.description && (
            <p className="text-sm text-gray-500 mt-1">{poll.description}</p>
          )}
          <p className="text-xs text-gray-400 mt-1">
            by {poll.creator_name} · {totalVotes} vote{totalVotes !== 1 ? 's' : ''}
          </p>
        </div>
        {poll.created_by === userId && (
          <button
            onClick={() => onDelete(poll.id)}
            className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="space-y-2">
        {poll.options.map((option) => {
          const voted = option.votes.some((v) => v.user_id === userId);
          const pct = totalVotes > 0 ? (option.votes.length / totalVotes) * 100 : 0;

          return (
            <button
              key={option.id}
              onClick={() => onVote(poll.id, option.id)}
              className={`relative w-full text-left p-3 rounded-lg border-2 transition-all duration-200 group overflow-hidden ${
                voted
                  ? 'border-brand-500 bg-brand-50'
                  : 'border-gray-200 hover:border-gray-300 bg-white'
              }`}
            >
              {/* Background bar */}
              <div
                className={`absolute inset-y-0 left-0 transition-all duration-500 ${
                  voted ? 'bg-brand-100' : 'bg-gray-100'
                }`}
                style={{ width: `${pct}%` }}
              />
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                      voted ? 'border-brand-500 bg-brand-500' : 'border-gray-300 group-hover:border-gray-400'
                    }`}
                  >
                    {voted && <Check className="w-3 h-3 text-white" />}
                  </div>
                  <span className={`text-sm font-medium ${voted ? 'text-brand-700' : 'text-gray-700'}`}>
                    {option.text}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {option.votes.length > 0 && (
                    <div className="flex -space-x-1">
                      {option.votes.slice(0, 5).map((v) => (
                        <div
                          key={v.id}
                          className="w-5 h-5 rounded-full bg-gray-200 border border-white text-[9px] font-bold flex items-center justify-center text-gray-600"
                          title={v.voter_name}
                        >
                          {v.voter_name.charAt(0).toUpperCase()}
                        </div>
                      ))}
                      {option.votes.length > 5 && (
                        <div className="w-5 h-5 rounded-full bg-gray-100 border border-white text-[9px] font-bold flex items-center justify-center text-gray-500">
                          +{option.votes.length - 5}
                        </div>
                      )}
                    </div>
                  )}
                  <span className="text-xs font-medium text-gray-500 w-8 text-right">
                    {Math.round(pct)}%
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CreatePollModal({
  userId,
  onClose,
  onCreated,
}: {
  userId: number;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('other');
  const [options, setOptions] = useState(['', '']);
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [saving, setSaving] = useState(false);

  const addOption = () => setOptions([...options, '']);
  const removeOption = (idx: number) => setOptions(options.filter((_, i) => i !== idx));
  const updateOption = (idx: number, val: string) =>
    setOptions(options.map((o, i) => (i === idx ? val : o)));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validOptions = options.filter((o) => o.trim());
    if (!title.trim() || validOptions.length < 2) return;

    setSaving(true);
    try {
      await api.createPoll({
        title: title.trim(),
        description: description.trim(),
        category,
        options: validOptions,
        created_by: userId,
        allow_multiple: allowMultiple,
      });
      onCreated();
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
          <h2 className="text-lg font-semibold text-gray-900">Create a Poll</h2>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
            <X className="w-5 h-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`flex items-center gap-2 p-2.5 rounded-lg border-2 text-sm font-medium transition-all ${
                    category === cat.value
                      ? 'border-brand-500 bg-brand-50 text-brand-700'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  <cat.icon className="w-4 h-4" />
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Question</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What would you like to ask?"
              className="input"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description (optional)</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add context..."
              className="input"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Options</label>
            <div className="space-y-2">
              {options.map((opt, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => updateOption(idx, e.target.value)}
                    placeholder={`Option ${idx + 1}`}
                    className="input"
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOption(idx)}
                      className="p-2 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button type="button" onClick={addOption} className="btn-ghost mt-2 text-sm">
              <Plus className="w-4 h-4" />
              Add option
            </button>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={allowMultiple}
              onChange={(e) => setAllowMultiple(e.target.checked)}
              className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
            />
            <span className="text-sm text-gray-700">Allow multiple votes per person</span>
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              disabled={!title.trim() || options.filter((o) => o.trim()).length < 2 || saving}
              className="btn-primary"
            >
              {saving ? 'Creating...' : 'Create Poll'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
