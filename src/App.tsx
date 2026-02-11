import { useState, useEffect, createContext, useContext } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { api } from './api';
import type { User } from './types';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import Polls from './components/Polls';
import Agenda from './components/Agenda';
import Notes from './components/Notes';
import ActionItems from './components/ActionItems';
import AIAssistant from './components/AIAssistant';
import Announcements from './components/Announcements';
import Login from './components/Login';

interface UserContextType {
  user: User;
  users: User[];
  refreshUsers: () => Promise<void>;
}

export const UserContext = createContext<UserContextType | null>(null);
export const useUser = () => {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error('useUser must be used within UserContext');
  return ctx;
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('offsite_user');
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        setUser(parsed);
      } catch {}
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (user) {
      api.getUsers().then(setUsers).catch(() => {});
    }
  }, [user]);

  const refreshUsers = async () => {
    const u = await api.getUsers();
    setUsers(u);
  };

  const handleLogin = async (name: string) => {
    const u = await api.login(name);
    setUser(u);
    localStorage.setItem('offsite_user', JSON.stringify(u));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('offsite_user');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-brand-600 border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <UserContext.Provider value={{ user, users, refreshUsers }}>
      <Layout user={user} onLogout={handleLogout}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/polls" element={<Polls />} />
          <Route path="/agenda" element={<Agenda />} />
          <Route path="/notes" element={<Notes />} />
          <Route path="/actions" element={<ActionItems />} />
          <Route path="/assistant" element={<AIAssistant />} />
          <Route path="/announcements" element={<Announcements />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </UserContext.Provider>
  );
}
