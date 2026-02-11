import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  BarChart3,
  StickyNote,
  CheckSquare,
  Calendar,
  ArrowRight,
  TrendingUp,
  Megaphone,
  Sparkles,
} from 'lucide-react';
import { api } from '../api';
import { useUser } from '../App';
import type { Stats, Announcement, Poll } from '../types';

export default function Dashboard() {
  const { user } = useUser();
  const [stats, setStats] = useState<Stats | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [recentPolls, setRecentPolls] = useState<Poll[]>([]);

  useEffect(() => {
    api.getStats().then(setStats).catch(() => {});
    api.getAnnouncements().then((a) => setAnnouncements(a.slice(0, 3))).catch(() => {});
    api.getPolls().then((p) => setRecentPolls(p.slice(0, 3))).catch(() => {});
  }, []);

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Welcome */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">
          {greeting()}, {user.name} 👋
        </h1>
        <p className="text-gray-500 mt-1">Welcome to the Q1 Tech Offsite planning hub</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          icon={<Users className="w-5 h-5" />}
          label="Team Members"
          value={stats?.users || 0}
          color="bg-blue-500"
        />
        <StatCard
          icon={<BarChart3 className="w-5 h-5" />}
          label="Active Polls"
          value={stats?.activePolls || 0}
          color="bg-purple-500"
        />
        <StatCard
          icon={<Calendar className="w-5 h-5" />}
          label="Agenda Items"
          value={stats?.agendaItems || 0}
          color="bg-amber-500"
        />
        <StatCard
          icon={<CheckSquare className="w-5 h-5" />}
          label="Actions Done"
          value={`${stats?.completedActions || 0}/${stats?.totalActions || 0}`}
          color="bg-emerald-500"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Quick Links */}
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <QuickLink
                to="/polls"
                icon={<BarChart3 className="w-5 h-5 text-purple-600" />}
                title="Vote on Polls"
                desc="Help decide dates, topics & guests"
                color="bg-purple-50"
              />
              <QuickLink
                to="/agenda"
                icon={<Calendar className="w-5 h-5 text-amber-600" />}
                title="View Agenda"
                desc="See the full schedule"
                color="bg-amber-50"
              />
              <QuickLink
                to="/notes"
                icon={<StickyNote className="w-5 h-5 text-blue-600" />}
                title="Add Notes"
                desc="Share ideas and take notes"
                color="bg-blue-50"
              />
              <QuickLink
                to="/assistant"
                icon={<Sparkles className="w-5 h-5 text-indigo-600" />}
                title="AI Assistant"
                desc="Get help planning the offsite"
                color="bg-indigo-50"
              />
            </div>
          </div>

          {/* Recent Polls */}
          {recentPolls.length > 0 && (
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">Recent Polls</h2>
                <Link to="/polls" className="text-sm text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1">
                  View all <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              <div className="space-y-3">
                {recentPolls.map((poll) => {
                  const totalVotes = poll.options.reduce(
                    (sum: number, opt: any) => sum + opt.votes.length,
                    0
                  );
                  return (
                    <Link
                      key={poll.id}
                      to="/polls"
                      className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div>
                        <p className="font-medium text-gray-900">{poll.title}</p>
                        <p className="text-sm text-gray-500">
                          {poll.options.length} options · {totalVotes} vote{totalVotes !== 1 ? 's' : ''}
                        </p>
                      </div>
                      <span className="badge-brand">{poll.category}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Announcements */}
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-gray-400" />
                Announcements
              </h2>
              <Link to="/announcements" className="text-sm text-brand-600 hover:text-brand-700 font-medium">
                View all
              </Link>
            </div>
            {announcements.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-4">No announcements yet</p>
            ) : (
              <div className="space-y-3">
                {announcements.map((a) => (
                  <div key={a.id} className="pb-3 border-b border-gray-100 last:border-0 last:pb-0">
                    <p className="font-medium text-sm text-gray-900">{a.title}</p>
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{a.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Progress */}
          {stats && stats.totalActions > 0 && (
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2 mb-4">
                <TrendingUp className="w-5 h-5 text-gray-400" />
                Progress
              </h2>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">Action Items</span>
                    <span className="font-medium text-gray-900">
                      {Math.round((stats.completedActions / stats.totalActions) * 100)}%
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                      style={{ width: `${(stats.completedActions / stats.totalActions) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  color: string;
}) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-3">
        <div className={`flex items-center justify-center w-10 h-10 rounded-lg text-white ${color}`}>
          {icon}
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-xs text-gray-500">{label}</p>
        </div>
      </div>
    </div>
  );
}

function QuickLink({
  to,
  icon,
  title,
  desc,
  color,
}: {
  to: string;
  icon: React.ReactNode;
  title: string;
  desc: string;
  color: string;
}) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:border-gray-300 hover:shadow-sm transition-all duration-200 group"
    >
      <div className={`flex items-center justify-center w-10 h-10 rounded-lg ${color}`}>
        {icon}
      </div>
      <div>
        <p className="font-medium text-gray-900 group-hover:text-brand-700 transition-colors">
          {title}
        </p>
        <p className="text-xs text-gray-500">{desc}</p>
      </div>
    </Link>
  );
}
