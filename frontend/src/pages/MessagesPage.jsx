import { useEffect, useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Send, Code2, ExternalLink, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Avatar from '../components/Avatar';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

const MessagesPage = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [threads, setThreads] = useState([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [selectedRoomCode, setSelectedRoomCode] = useState('');
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef(null);

  const fetchThreads = useCallback(async () => {
    try {
      const { data } = await api.get('/messages/threads/me');
      setThreads(data.threads || []);
      if (data.threads?.length && !selectedRoomCode) {
        setSelectedRoomCode(data.threads[0].room.roomId);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load message threads.');
    } finally {
      setLoadingThreads(false);
    }
  }, [selectedRoomCode]);

  useEffect(() => {
    fetchThreads();
  }, [fetchThreads]);

  useEffect(() => {
    if (!selectedRoomCode) return;

    const loadRoomMessages = async () => {
      setLoadingMessages(true);
      try {
        const { data } = await api.get(`/messages/${selectedRoomCode}`);
        setMessages(data.messages || []);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load messages.');
      } finally {
        setLoadingMessages(false);
      }
    };

    loadRoomMessages();
  }, [selectedRoomCode]);

  useEffect(() => {
    if (!socket || !selectedRoomCode) return;

    socket.emit('room:join', { roomId: selectedRoomCode });

    const handleIncoming = (msg) => {
      if (msg.roomCode === selectedRoomCode) {
        setMessages((prev) => {
          if (prev.some((m) => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
      }
      setThreads((prev) =>
        prev.map((t) =>
          t.room.roomId === msg.roomCode ? { ...t, lastMessage: msg } : t
        )
      );
    };

    socket.on('chat:message', handleIncoming);
    return () => {
      socket.off('chat:message', handleIncoming);
    };
  }, [socket, selectedRoomCode]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || !selectedRoomCode) return;

    setSending(true);
    try {
      const { data } = await api.post('/messages', {
        roomId: selectedRoomCode,
        content: text.trim(),
      });
      setMessages((prev) => {
        if (prev.some((m) => m._id === data.message._id)) return prev;
        return [...prev, data.message];
      });
      setText('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const activeThread = threads.find((t) => t.room.roomId === selectedRoomCode);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <MessageSquare className="w-6 h-6 text-violet-400" />
            Room Messages
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time chat history across all coding rooms you belong to
          </p>
        </div>

        {loadingThreads ? (
          <LoadingSpinner label="Loading conversations..." />
        ) : threads.length === 0 ? (
          <div className="cc-card p-12 text-center space-y-3">
            <MessageSquare className="w-10 h-10 text-violet-400 mx-auto opacity-80" />
            <h3 className="text-lg font-semibold text-white">No room chats yet</h3>
            <p className="text-sm text-slate-400">
              Create or join a coding room to start chatting with collaborators.
            </p>
            <Link to="/rooms" className="cc-btn-primary">
              Browse Coding Rooms
            </Link>
          </div>
        ) : (
          <div className="cc-card overflow-hidden grid grid-cols-1 lg:grid-cols-12 h-[600px]">
            {/* Thread list */}
            <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-navy-800 overflow-y-auto divide-y divide-navy-800/70">
              {threads.map((t) => {
                const isSelected = t.room.roomId === selectedRoomCode;
                return (
                  <button
                    key={t.room._id}
                    type="button"
                    onClick={() => setSelectedRoomCode(t.room.roomId)}
                    className={`w-full text-left p-4 transition-colors ${
                      isSelected ? 'bg-violet-600/15 border-l-2 border-violet-500' : 'hover:bg-navy-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-white truncate">{t.room.name}</p>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-navy-800 text-violet-300">
                        {t.room.roomId}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 truncate mt-1">
                      {t.lastMessage
                        ? `${t.lastMessage.senderName}: ${t.lastMessage.content}`
                        : 'No messages yet'}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active chat pane */}
            <div className="lg:col-span-8 flex flex-col h-full overflow-hidden">
              {activeThread && (
                <div className="px-5 py-3.5 border-b border-navy-800 flex items-center justify-between bg-navy-950/50">
                  <div>
                    <h3 className="text-sm font-semibold text-white">{activeThread.room.name}</h3>
                    <p className="text-xs text-slate-400 font-mono">{activeThread.room.roomId}</p>
                  </div>
                  <Link
                    to={`/rooms/${activeThread.room.roomId}`}
                    className="cc-btn-secondary py-1.5 px-3 text-xs"
                  >
                    <Code2 className="w-3.5 h-3.5 text-violet-400" />
                    Open Workspace
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {loadingMessages ? (
                  <LoadingSpinner label="Loading messages..." />
                ) : messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">
                    No messages in this room yet. Say hello!
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMine =
                      (msg.sender?._id || msg.sender) === user?._id;
                    return (
                      <div
                        key={msg._id}
                        className={`flex items-start gap-2.5 ${
                          isMine ? 'flex-row-reverse text-right' : ''
                        }`}
                      >
                        <Avatar user={msg.sender || { name: msg.senderName }} size="sm" />
                        <div
                          className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-xs ${
                            isMine
                              ? 'bg-violet-600/25 border border-violet-500/30 text-slate-100'
                              : 'bg-navy-800 border border-navy-700 text-slate-200'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-semibold text-violet-300">{msg.senderName}</span>
                            <span className="text-[10px] text-slate-500">
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap break-words text-left">{msg.content}</p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={handleSend} className="p-4 border-t border-navy-800 flex gap-2">
                <input
                  type="text"
                  placeholder="Write a message to this room..."
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="cc-input"
                />
                <button type="submit" disabled={sending || !text.trim()} className="cc-btn-primary">
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default MessagesPage;
