import { useState, useRef, useEffect } from 'react';
import { Bot, Send, Settings, X, Sparkles, Trash2, AlertCircle } from 'lucide-react';
import { useUser } from '../App';

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
}

const SYSTEM_PROMPT = `You are a helpful AI assistant for a team's Q1 Tech Offsite planning. You can help with:
- Suggesting agenda topics and session formats
- Planning logistics (venue, food, travel)
- Team-building activity ideas
- Facilitating brainstorms
- Writing session descriptions
- Creating templates for retrospectives
- Suggesting icebreakers and energizers

Be concise, practical, and enthusiastic about helping plan a great offsite!`;

const SUGGESTIONS = [
  'Suggest 5 icebreaker activities for a tech team',
  'What are good agenda topics for a Q1 planning offsite?',
  'Help me plan a team retrospective session',
  'Suggest Q&A guests for engineering topics',
  'What food/snacks work best for all-day offsites?',
  'Ideas for team-building activities that are actually fun',
];

export default function AIAssistant() {
  const { user } = useUser();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('offsite_ai_key') || '');
  const [apiUrl, setApiUrl] = useState(
    () => localStorage.getItem('offsite_ai_url') || 'https://api.openai.com/v1/chat/completions'
  );
  const [model, setModel] = useState(() => localStorage.getItem('offsite_ai_model') || 'gpt-4o-mini');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const saveSettings = () => {
    localStorage.setItem('offsite_ai_key', apiKey);
    localStorage.setItem('offsite_ai_url', apiUrl);
    localStorage.setItem('offsite_ai_model', model);
    setShowSettings(false);
  };

  const sendMessage = async (content: string) => {
    if (!content.trim()) return;
    if (!apiKey) {
      setShowSettings(true);
      return;
    }

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: content.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            ...messages.map((m) => ({ role: m.role, content: m.content })),
            { role: 'user', content: content.trim() },
          ],
          temperature: 0.7,
          max_tokens: 1000,
        }),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const data = await response.json();
      const assistantContent = data.choices?.[0]?.message?.content || 'Sorry, I could not generate a response.';

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: assistantContent,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `⚠️ Error: ${err.message}. Please check your API settings.`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    }

    setLoading(false);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 h-[calc(100vh-2rem)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Bot className="w-7 h-7 text-brand-600" />
            AI Assistant
          </h1>
          <p className="text-gray-500 mt-1">Your offsite planning copilot</p>
        </div>
        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <button
              onClick={() => setMessages([])}
              className="btn-ghost text-sm"
            >
              <Trash2 className="w-4 h-4" />
              Clear
            </button>
          )}
          <button onClick={() => setShowSettings(true)} className="btn-secondary text-sm">
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 card overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8">
              <div className="w-16 h-16 rounded-2xl bg-brand-50 flex items-center justify-center mb-4">
                <Sparkles className="w-8 h-8 text-brand-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                How can I help with the offsite?
              </h3>
              <p className="text-gray-500 mb-6 max-w-md">
                I can help brainstorm agenda topics, suggest activities, plan logistics, and more.
                {!apiKey && (
                  <span className="block mt-2 text-amber-600">
                    <AlertCircle className="w-4 h-4 inline mr-1" />
                    Configure your API key in Settings to get started.
                  </span>
                )}
              </p>
              <div className="grid sm:grid-cols-2 gap-2 w-full max-w-lg">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => sendMessage(s)}
                    className="text-left text-sm p-3 rounded-lg border border-gray-200 text-gray-600 hover:border-brand-300 hover:text-brand-700 hover:bg-brand-50 transition-all"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 animate-fadeIn ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold ${
                      msg.role === 'user'
                        ? 'text-white'
                        : 'bg-brand-100 text-brand-700'
                    }`}
                    style={msg.role === 'user' ? { backgroundColor: user.avatar_color } : {}}
                  >
                    {msg.role === 'user' ? user.name.charAt(0).toUpperCase() : <Bot className="w-4 h-4" />}
                  </div>
                  <div
                    className={`max-w-[75%] rounded-xl px-4 py-3 text-sm ${
                      msg.role === 'user'
                        ? 'bg-brand-600 text-white'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex gap-3 animate-fadeIn">
                  <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0">
                    <Bot className="w-4 h-4 text-brand-700" />
                  </div>
                  <div className="bg-gray-100 rounded-xl px-4 py-3">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input */}
        <div className="border-t border-gray-200 p-4">
          <div className="flex gap-3 items-end">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about offsite planning..."
              rows={1}
              className="input resize-none max-h-32"
              style={{ height: 'auto', minHeight: '42px' }}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || loading}
              className="btn-primary flex-shrink-0 px-3"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md animate-fadeIn">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-900">AI Settings</h2>
              <button onClick={() => setShowSettings(false)} className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">API Key</label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="sk-..."
                  className="input"
                />
                <p className="text-xs text-gray-500 mt-1">Your key is stored locally in your browser</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">API URL</label>
                <input
                  type="text"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  className="input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Model</label>
                <input
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="input"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button onClick={() => setShowSettings(false)} className="btn-secondary">Cancel</button>
                <button onClick={saveSettings} className="btn-primary">Save Settings</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
