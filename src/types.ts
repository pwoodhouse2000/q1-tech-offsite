export interface User {
  id: number;
  name: string;
  avatar_color: string;
  created_at: string;
}

export interface PollOption {
  id: number;
  poll_id: number;
  text: string;
  votes: PollVote[];
}

export interface PollVote {
  id: number;
  poll_option_id: number;
  user_id: number;
  voter_name: string;
}

export interface Poll {
  id: number;
  title: string;
  description: string;
  category: 'date' | 'agenda' | 'guest' | 'other';
  created_by: number;
  creator_name: string;
  is_active: number;
  allow_multiple: number;
  options: PollOption[];
  created_at: string;
}

export interface AgendaItem {
  id: number;
  title: string;
  description: string;
  speaker: string;
  start_time: string;
  end_time: string;
  day: number;
  category: string;
  order_index: number;
  created_at: string;
}

export interface Note {
  id: number;
  title: string;
  content: string;
  author_id: number;
  author_name: string;
  avatar_color: string;
  is_shared: number;
  tags: string;
  created_at: string;
  updated_at: string;
}

export interface ActionItem {
  id: number;
  title: string;
  description: string;
  assignee_id: number | null;
  assignee_name: string | null;
  assignee_color: string | null;
  status: 'pending' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  due_date: string | null;
  created_by: number;
  creator_name: string;
  created_at: string;
  updated_at: string;
}

export interface Announcement {
  id: number;
  title: string;
  content: string;
  author_id: number;
  author_name: string;
  avatar_color: string;
  pinned: number;
  created_at: string;
}

export interface Stats {
  users: number;
  activePolls: number;
  sharedNotes: number;
  totalActions: number;
  completedActions: number;
  agendaItems: number;
}
