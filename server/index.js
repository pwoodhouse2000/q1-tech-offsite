import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import db from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(join(__dirname, '..', 'dist')));
}

// ─── Users ──────────────────────────────────────────
app.post('/api/users', (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  const colors = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ef4444', '#14b8a6'];
  const avatar_color = colors[Math.floor(Math.random() * colors.length)];

  try {
    const existing = db.prepare('SELECT * FROM users WHERE name = ?').get(name);
    if (existing) return res.json(existing);

    const result = db.prepare('INSERT INTO users (name, avatar_color) VALUES (?, ?)').run(name, avatar_color);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/users', (req, res) => {
  const users = db.prepare('SELECT * FROM users ORDER BY name').all();
  res.json(users);
});

// ─── Polls ──────────────────────────────────────────
app.get('/api/polls', (req, res) => {
  const { category } = req.query;
  let polls;
  if (category) {
    polls = db.prepare('SELECT * FROM polls WHERE category = ? ORDER BY created_at DESC').all(category);
  } else {
    polls = db.prepare('SELECT * FROM polls ORDER BY created_at DESC').all();
  }

  // Attach options and votes
  const getOptions = db.prepare('SELECT * FROM poll_options WHERE poll_id = ?');
  const getVotes = db.prepare(`
    SELECT pv.*, u.name as voter_name
    FROM poll_votes pv
    JOIN users u ON u.id = pv.user_id
    WHERE pv.poll_option_id = ?
  `);
  const getCreator = db.prepare('SELECT name FROM users WHERE id = ?');

  polls = polls.map(poll => {
    const creator = getCreator.get(poll.created_by);
    const options = getOptions.all(poll.id).map(opt => ({
      ...opt,
      votes: getVotes.all(opt.id),
    }));
    return { ...poll, options, creator_name: creator?.name || 'Unknown' };
  });

  res.json(polls);
});

app.post('/api/polls', (req, res) => {
  const { title, description, category, options, created_by, allow_multiple } = req.body;
  if (!title || !category || !options?.length) {
    return res.status(400).json({ error: 'Title, category, and options are required' });
  }

  try {
    const result = db.prepare(
      'INSERT INTO polls (title, description, category, created_by, allow_multiple) VALUES (?, ?, ?, ?, ?)'
    ).run(title, description || '', category, created_by, allow_multiple ? 1 : 0);

    const pollId = result.lastInsertRowid;
    const insertOption = db.prepare('INSERT INTO poll_options (poll_id, text) VALUES (?, ?)');
    for (const opt of options) {
      insertOption.run(pollId, opt);
    }

    res.json({ id: pollId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/polls/:pollId/vote', (req, res) => {
  const { pollId } = req.params;
  const { option_id, user_id } = req.body;

  try {
    const poll = db.prepare('SELECT * FROM polls WHERE id = ?').get(pollId);
    if (!poll) return res.status(404).json({ error: 'Poll not found' });

    if (!poll.allow_multiple) {
      // Remove existing votes for this user on this poll
      const optionIds = db.prepare('SELECT id FROM poll_options WHERE poll_id = ?').all(pollId).map(o => o.id);
      if (optionIds.length > 0) {
        const placeholders = optionIds.map(() => '?').join(',');
        db.prepare(`DELETE FROM poll_votes WHERE user_id = ? AND poll_option_id IN (${placeholders})`).run(user_id, ...optionIds);
      }
    }

    // Check if already voted for this option
    const existing = db.prepare('SELECT * FROM poll_votes WHERE poll_option_id = ? AND user_id = ?').get(option_id, user_id);
    if (existing) {
      db.prepare('DELETE FROM poll_votes WHERE id = ?').run(existing.id);
      return res.json({ action: 'unvoted' });
    }

    db.prepare('INSERT INTO poll_votes (poll_option_id, user_id) VALUES (?, ?)').run(option_id, user_id);
    res.json({ action: 'voted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/polls/:pollId', (req, res) => {
  try {
    db.prepare('DELETE FROM polls WHERE id = ?').run(req.params.pollId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Agenda ─────────────────────────────────────────
app.get('/api/agenda', (req, res) => {
  const items = db.prepare('SELECT * FROM agenda_items ORDER BY day, order_index, start_time').all();
  res.json(items);
});

app.post('/api/agenda', (req, res) => {
  const { title, description, speaker, start_time, end_time, day, category } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  try {
    const maxOrder = db.prepare('SELECT MAX(order_index) as max_idx FROM agenda_items WHERE day = ?').get(day || 1);
    const order_index = (maxOrder?.max_idx || 0) + 1;

    const result = db.prepare(
      'INSERT INTO agenda_items (title, description, speaker, start_time, end_time, day, category, order_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(title, description || '', speaker || '', start_time || '', end_time || '', day || 1, category || 'session', order_index);

    const item = db.prepare('SELECT * FROM agenda_items WHERE id = ?').get(result.lastInsertRowid);
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/agenda/:id', (req, res) => {
  const { title, description, speaker, start_time, end_time, day, category, order_index } = req.body;
  try {
    db.prepare(
      'UPDATE agenda_items SET title=?, description=?, speaker=?, start_time=?, end_time=?, day=?, category=?, order_index=? WHERE id=?'
    ).run(title, description || '', speaker || '', start_time || '', end_time || '', day || 1, category || 'session', order_index || 0, req.params.id);

    const item = db.prepare('SELECT * FROM agenda_items WHERE id = ?').get(req.params.id);
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/agenda/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM agenda_items WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Notes ──────────────────────────────────────────
app.get('/api/notes', (req, res) => {
  const { user_id, shared } = req.query;
  let notes;
  if (shared === '1') {
    notes = db.prepare(`
      SELECT n.*, u.name as author_name, u.avatar_color
      FROM notes n
      JOIN users u ON u.id = n.author_id
      WHERE n.is_shared = 1
      ORDER BY n.updated_at DESC
    `).all();
  } else if (user_id) {
    notes = db.prepare(`
      SELECT n.*, u.name as author_name, u.avatar_color
      FROM notes n
      JOIN users u ON u.id = n.author_id
      WHERE n.author_id = ?
      ORDER BY n.updated_at DESC
    `).all(user_id);
  } else {
    notes = db.prepare(`
      SELECT n.*, u.name as author_name, u.avatar_color
      FROM notes n
      JOIN users u ON u.id = n.author_id
      ORDER BY n.updated_at DESC
    `).all();
  }
  res.json(notes);
});

app.post('/api/notes', (req, res) => {
  const { title, content, author_id, is_shared, tags } = req.body;
  if (!title || !author_id) return res.status(400).json({ error: 'Title and author are required' });

  try {
    const result = db.prepare(
      'INSERT INTO notes (title, content, author_id, is_shared, tags) VALUES (?, ?, ?, ?, ?)'
    ).run(title, content || '', author_id, is_shared ? 1 : 0, tags || '');

    const note = db.prepare('SELECT n.*, u.name as author_name, u.avatar_color FROM notes n JOIN users u ON u.id = n.author_id WHERE n.id = ?').get(result.lastInsertRowid);
    res.json(note);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/notes/:id', (req, res) => {
  const { title, content, is_shared, tags } = req.body;
  try {
    db.prepare(
      'UPDATE notes SET title=?, content=?, is_shared=?, tags=?, updated_at=CURRENT_TIMESTAMP WHERE id=?'
    ).run(title, content || '', is_shared ? 1 : 0, tags || '', req.params.id);

    const note = db.prepare('SELECT n.*, u.name as author_name, u.avatar_color FROM notes n JOIN users u ON u.id = n.author_id WHERE n.id = ?').get(req.params.id);
    res.json(note);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/notes/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM notes WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Action Items ───────────────────────────────────
app.get('/api/actions', (req, res) => {
  const items = db.prepare(`
    SELECT ai.*,
      creator.name as creator_name,
      assignee.name as assignee_name,
      assignee.avatar_color as assignee_color
    FROM action_items ai
    LEFT JOIN users creator ON creator.id = ai.created_by
    LEFT JOIN users assignee ON assignee.id = ai.assignee_id
    ORDER BY
      CASE ai.priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 WHEN 'low' THEN 2 END,
      ai.created_at DESC
  `).all();
  res.json(items);
});

app.post('/api/actions', (req, res) => {
  const { title, description, assignee_id, priority, due_date, created_by } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  try {
    const result = db.prepare(
      'INSERT INTO action_items (title, description, assignee_id, priority, due_date, created_by) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(title, description || '', assignee_id || null, priority || 'medium', due_date || null, created_by);

    const item = db.prepare(`
      SELECT ai.*, creator.name as creator_name, assignee.name as assignee_name, assignee.avatar_color as assignee_color
      FROM action_items ai
      LEFT JOIN users creator ON creator.id = ai.created_by
      LEFT JOIN users assignee ON assignee.id = ai.assignee_id
      WHERE ai.id = ?
    `).get(result.lastInsertRowid);
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/actions/:id', (req, res) => {
  const { title, description, assignee_id, status, priority, due_date } = req.body;
  try {
    db.prepare(
      'UPDATE action_items SET title=?, description=?, assignee_id=?, status=?, priority=?, due_date=?, updated_at=CURRENT_TIMESTAMP WHERE id=?'
    ).run(title, description || '', assignee_id || null, status || 'pending', priority || 'medium', due_date || null, req.params.id);

    const item = db.prepare(`
      SELECT ai.*, creator.name as creator_name, assignee.name as assignee_name, assignee.avatar_color as assignee_color
      FROM action_items ai
      LEFT JOIN users creator ON creator.id = ai.created_by
      LEFT JOIN users assignee ON assignee.id = ai.assignee_id
      WHERE ai.id = ?
    `).get(req.params.id);
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/actions/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM action_items WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Announcements ──────────────────────────────────
app.get('/api/announcements', (req, res) => {
  const items = db.prepare(`
    SELECT a.*, u.name as author_name, u.avatar_color
    FROM announcements a
    JOIN users u ON u.id = a.author_id
    ORDER BY a.pinned DESC, a.created_at DESC
  `).all();
  res.json(items);
});

app.post('/api/announcements', (req, res) => {
  const { title, content, author_id, pinned } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'Title and content are required' });

  try {
    const result = db.prepare(
      'INSERT INTO announcements (title, content, author_id, pinned) VALUES (?, ?, ?, ?)'
    ).run(title, content, author_id, pinned ? 1 : 0);

    const item = db.prepare('SELECT a.*, u.name as author_name, u.avatar_color FROM announcements a JOIN users u ON u.id = a.author_id WHERE a.id = ?').get(result.lastInsertRowid);
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/announcements/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM announcements WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── Stats ──────────────────────────────────────────
app.get('/api/stats', (req, res) => {
  const users = db.prepare('SELECT COUNT(*) as count FROM users').get();
  const polls = db.prepare('SELECT COUNT(*) as count FROM polls WHERE is_active = 1').get();
  const notes = db.prepare('SELECT COUNT(*) as count FROM notes WHERE is_shared = 1').get();
  const actions = db.prepare('SELECT COUNT(*) as count FROM action_items').get();
  const actionsDone = db.prepare("SELECT COUNT(*) as count FROM action_items WHERE status = 'done'").get();
  const agenda = db.prepare('SELECT COUNT(*) as count FROM agenda_items').get();

  res.json({
    users: users.count,
    activePolls: polls.count,
    sharedNotes: notes.count,
    totalActions: actions.count,
    completedActions: actionsDone.count,
    agendaItems: agenda.count,
  });
});

// SPA fallback for production
if (process.env.NODE_ENV === 'production') {
  app.get('*', (req, res) => {
    res.sendFile(join(__dirname, '..', 'dist', 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`🏔️  Q1 Tech Offsite server running on http://localhost:${PORT}`);
});
