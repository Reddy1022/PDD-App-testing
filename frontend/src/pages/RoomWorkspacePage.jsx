import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  Copy,
  Check,
  Save,
  Wand2,
  Download,
  Users,
  MessageSquare,
  Activity,
  Terminal,
  LogOut,
  Trash2,
  UserPlus,
  Send,
  Lock,
  Globe,
  Wifi,
  WifiOff,
  Loader2,
  Link as LinkIcon,
  PanelRightClose,
  PanelRightOpen,
  Mail,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../layouts/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Avatar from '../components/Avatar';
import Modal from '../components/Modal';
import CodeExecutionPanel from '../components/CodeExecutionPanel';
import api from '../services/api';
import {
  applyLocalTextToYDoc,
  applyRemoteYUpdate,
  createYDoc,
} from '../services/yjsSync';
import { LANGUAGES, LANGUAGE_LIST } from '../services/languages';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useEditorPreferences } from '../hooks/useEditorPreferences';

const RoomWorkspacePage = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const { prefs } = useEditorPreferences();

  const editorRef = useRef(null);
  const ydocRef = useRef(null);
  const isApplyingRemoteRef = useRef(false);
  const editorTypingTimerRef = useRef(null);
  const chatTypingTimerRef = useRef(null);
  const autoSaveTimerRef = useRef(null);
  const messagesEndRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [room, setRoom] = useState(null);
  const [isCreator, setIsCreator] = useState(false);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [members, setMembers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activityHistory, setActivityHistory] = useState([]);

  const [rightTab, setRightTab] = useState('chat'); // 'chat' | 'members' | 'activity'
  const [showSidebar, setShowSidebar] = useState(true);
  const [showRunner, setShowRunner] = useState(true);
  const [plainEditor, setPlainEditor] = useState(false);

  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const [typingUsers, setTypingUsers] = useState({}); // userId -> { name, context }
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteIdentifier, setInviteIdentifier] = useState('');
  const [inviting, setInviting] = useState(false);
  const [pendingInviteEmail, setPendingInviteEmail] = useState('');
  const [registeredDevs, setRegisteredDevs] = useState([]);
  const [lanIps, setLanIps] = useState([]);

  useEffect(() => {
    api
      .get('/health')
      .then((res) => setLanIps(res.data?.lanIps || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!showInviteModal) return;
    api
      .get('/users')
      .then((res) => {
        setRegisteredDevs(
          (res.data?.developers || []).filter((d) => d._id !== user?._id)
        );
      })
      .catch(() => {});
  }, [showInviteModal, user?._id]);

  const normalizedRoomCode = (room?.roomId || roomId || '').toUpperCase();

  // Apply remote code via minimal diff so local cursor, typing, and undo history stay intact
  const applyRemoteCodeToEditor = useCallback((nextCode) => {
    setCode(nextCode);
    const editor = editorRef.current;
    if (!editor) return;
    const model = editor.getModel();
    if (!model) return;
    const currentVal = model.getValue();
    if (currentVal === nextCode) return;

    let start = 0;
    const minLen = Math.min(currentVal.length, nextCode.length);
    while (start < minLen && currentVal[start] === nextCode[start]) start += 1;

    let prevEnd = currentVal.length;
    let nextEnd = nextCode.length;
    while (prevEnd > start && nextEnd > start && currentVal[prevEnd - 1] === nextCode[nextEnd - 1]) {
      prevEnd -= 1;
      nextEnd -= 1;
    }

    const startPos = model.getPositionAt(start);
    const endPos = model.getPositionAt(prevEnd);
    const replacement = nextCode.slice(start, nextEnd);

    isApplyingRemoteRef.current = true;
    try {
      editor.executeEdits('remote-sync', [
        {
          range: {
            startLineNumber: startPos.lineNumber,
            startColumn: startPos.column,
            endLineNumber: endPos.lineNumber,
            endColumn: endPos.column,
          },
          text: replacement,
          forceMoveMarkers: false,
        },
      ]);
    } finally {
      isApplyingRemoteRef.current = false;
    }
  }, []);

  // Load room metadata & message history via REST (ensuring membership via /join if needed)
  useEffect(() => {
    let active = true;
    const initRoom = async () => {
      setLoading(true);
      try {
        let roomRes;
        try {
          roomRes = await api.get(`/rooms/${roomId}`);
        } catch (err) {
          if (err.response?.status === 403) {
            roomRes = await api.post('/rooms/join', { roomId });
          } else {
            throw err;
          }
        }

        if (!active) return;
        const r = roomRes.data.room;
        setRoom(r);
        setIsCreator(
          roomRes.data.isCreator ?? r.creator?._id === user?._id ?? r.creator === user?._id
        );
        // Keep Y.Doc empty until server yjsState arrives so initial text is never duplicated
        ydocRef.current = createYDoc('');
        applyRemoteCodeToEditor(r.code || '');
        setLanguage(r.language || 'javascript');
        setMembers(roomRes.data.members || []);
        setActivityHistory((r.activityHistory || []).slice(-20).reverse());

        // Ensure current user is added as a member if entering a public room directly via URL
        const isAlreadyMember = (roomRes.data.members || []).some(
          (m) => (m.user?._id || m.user) === user?._id
        );
        if (!isAlreadyMember) {
          const joinRes = await api.post('/rooms/join', { roomId: r.roomId });
          if (active) {
            setMembers(joinRes.data.members || []);
          }
        }

        const msgRes = await api.get(`/messages/${r.roomId}`);
        if (active) {
          setMessages(msgRes.data.messages || []);
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Unable to open coding room.');
        navigate('/rooms');
      } finally {
        if (active) setLoading(false);
      }
    };

    initRoom();
    return () => {
      active = false;
    };
  }, [roomId, navigate, user?._id]);

  // Socket.IO room lifecycle & real-time events
  useEffect(() => {
    if (!socket || !room?.roomId) return;

    const codeId = room.roomId;

    const joinSocketRoom = () => {
      socket.emit('room:join', { roomId: codeId }, (ack) => {
        if (ack && !ack.ok) {
          toast.error(ack.message || 'Socket sync error');
        } else if (ack?.yjsState) {
          ydocRef.current = createYDoc('');
          const merged = applyRemoteYUpdate(ydocRef.current, ack.yjsState, 'remote-sync');
          applyRemoteCodeToEditor(merged);
        }
      });
    };

    if (socket.connected) {
      joinSocketRoom();
    }

    const handleSync = (payload) => {
      if (payload.roomId !== codeId) return;
      if (payload.yjsState) {
        ydocRef.current = createYDoc('');
        const merged = applyRemoteYUpdate(ydocRef.current, payload.yjsState, 'remote-sync');
        applyRemoteCodeToEditor(merged);
      } else if (typeof payload.code === 'string') {
        if (!ydocRef.current) ydocRef.current = createYDoc(payload.code);
        else applyLocalTextToYDoc(ydocRef.current, payload.code, 'bootstrap');
        applyRemoteCodeToEditor(payload.code);
      }
      if (payload.language) setLanguage(payload.language);
      if (payload.members) setMembers(payload.members);
      if (payload.activityHistory) setActivityHistory(payload.activityHistory);
    };

    const handleYjsUpdate = (payload) => {
      if (payload.roomId !== codeId || !payload.update) return;
      if (!ydocRef.current) ydocRef.current = createYDoc('');
      const merged = applyRemoteYUpdate(ydocRef.current, payload.update, 'remote-sync');
      applyRemoteCodeToEditor(merged);
      if (payload.language) setLanguage(payload.language);
    };

    const handleCodeUpdate = (payload) => {
      if (payload.roomId !== codeId) return;
      if (typeof payload.code === 'string') {
        const yjsText = ydocRef.current?.getText('code').toString();
        if (yjsText !== payload.code) {
          if (!ydocRef.current) ydocRef.current = createYDoc(payload.code);
          else applyLocalTextToYDoc(ydocRef.current, payload.code, 'bootstrap');
          applyRemoteCodeToEditor(payload.code);
        }
      }
      if (payload.language) {
        setLanguage(payload.language);
      }
    };

    const handleLanguageUpdated = (payload) => {
      if (payload.roomId !== codeId) return;
      setLanguage(payload.language);
      if (payload.activityHistory) setActivityHistory(payload.activityHistory);
      toast(`${payload.updatedBy} switched language to ${LANGUAGES[payload.language]?.label || payload.language}`);
    };

    const handleCodeSaved = (payload) => {
      if (payload.roomId !== codeId) return;
      setLastSavedAt(payload.savedAt);
      if (payload.activityHistory) setActivityHistory(payload.activityHistory);
      if (payload.savedBy !== user?.name) {
        toast.success(`${payload.savedBy} saved the code`);
      }
    };

    const handlePresence = (payload) => {
      if (payload.roomId !== codeId) return;
      if (payload.members) setMembers(payload.members);
      if (payload.activityHistory) setActivityHistory(payload.activityHistory);
    };

    const handleTyping = (payload) => {
      if (payload.roomId !== codeId || payload.userId === user?._id) return;
      setTypingUsers((prev) => {
        const next = { ...prev };
        if (payload.isTyping) {
          next[payload.userId] = { name: payload.name, context: payload.context };
        } else {
          delete next[payload.userId];
        }
        return next;
      });
    };

    const handleChatMessage = (msg) => {
      if (msg.roomCode && msg.roomCode !== codeId) return;
      setMessages((prev) => {
        if (prev.some((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
    };

    const handleMessageUpdated = (msg) => {
      if (msg.roomCode && msg.roomCode !== codeId) return;
      setMessages((prev) => prev.map((m) => (m._id === msg._id ? { ...m, ...msg } : m)));
    };

    const handleMessageDeleted = ({ messageId, roomId: rId }) => {
      if (rId && rId !== codeId) return;
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
    };

    const handleRoomDeleted = (payload) => {
      if (payload.roomId !== codeId) return;
      toast.error(`Room was deleted by ${payload.deletedBy}`);
      navigate('/rooms');
    };

    socket.on('connect', joinSocketRoom);
    socket.on('room:sync', handleSync);
    socket.on('yjs:update', handleYjsUpdate);
    socket.on('code:update', handleCodeUpdate);
    socket.on('code:updated', handleCodeUpdate);
    socket.on('code:language-updated', handleLanguageUpdated);
    socket.on('code:saved', handleCodeSaved);
    socket.on('room:presence', handlePresence);
    socket.on('typing:update', handleTyping);
    socket.on('chat:message', handleChatMessage);
    socket.on('message:created', handleChatMessage);
    socket.on('message:updated', handleMessageUpdated);
    socket.on('message:deleted', handleMessageDeleted);
    socket.on('room:deleted', handleRoomDeleted);

    return () => {
      socket.emit('room:leave', { roomId: codeId });
      socket.off('connect', joinSocketRoom);
      socket.off('room:sync', handleSync);
      socket.off('yjs:update', handleYjsUpdate);
      socket.off('code:update', handleCodeUpdate);
      socket.off('code:updated', handleCodeUpdate);
      socket.off('code:language-updated', handleLanguageUpdated);
      socket.off('code:saved', handleCodeSaved);
      socket.off('room:presence', handlePresence);
      socket.off('typing:update', handleTyping);
      socket.off('chat:message', handleChatMessage);
      socket.off('message:created', handleChatMessage);
      socket.off('message:updated', handleMessageUpdated);
      socket.off('message:deleted', handleMessageDeleted);
      socket.off('room:deleted', handleRoomDeleted);
    };
  }, [socket, room?.roomId, user?._id, user?.name, applyRemoteCodeToEditor, navigate]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, rightTab]);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      clearTimeout(editorTypingTimerRef.current);
      clearTimeout(chatTypingTimerRef.current);
      clearTimeout(autoSaveTimerRef.current);
    };
  }, []);

  const handleEditorChange = (value) => {
    if (isApplyingRemoteRef.current) return;
    const nextCode = value ?? '';
    setCode(nextCode);

    if (socket && normalizedRoomCode) {
      let yjsUpdate = null;
      if (!ydocRef.current) {
        ydocRef.current = createYDoc(nextCode);
      } else {
        yjsUpdate = applyLocalTextToYDoc(ydocRef.current, nextCode, 'local-editor');
      }
      if (yjsUpdate) {
        socket.emit('yjs:update', {
          roomId: normalizedRoomCode,
          update: yjsUpdate,
          language,
        });
      } else {
        socket.emit('code:change', {
          roomId: normalizedRoomCode,
          code: nextCode,
          language,
        });
      }

      const pos = editorRef.current?.getPosition?.();
      if (pos) {
        socket.emit('code:cursor', {
          roomId: normalizedRoomCode,
          line: pos.lineNumber,
          column: pos.column,
        });
      }

      socket.emit('typing:start', { roomId: normalizedRoomCode, context: 'editor' });
      clearTimeout(editorTypingTimerRef.current);
      editorTypingTimerRef.current = setTimeout(() => {
        socket.emit('typing:stop', { roomId: normalizedRoomCode, context: 'editor' });
      }, 1200);
    }

    if (prefs.autoSave && normalizedRoomCode) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = setTimeout(async () => {
        try {
          await api.put(`/rooms/${normalizedRoomCode}`, { code: nextCode, language });
          setLastSavedAt(new Date().toISOString());
        } catch {
          // ignore silent autosave failure
        }
      }, 2500);
    }
  };

  const handleLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    if (socket && normalizedRoomCode) {
      socket.emit('code:language-change', {
        roomId: normalizedRoomCode,
        language: nextLang,
      });
    }
  };

  const handleManualSave = async () => {
    setSaving(true);
    try {
      await api.put(`/rooms/${normalizedRoomCode}`, {
        code,
        language,
        manualSave: true,
      });
      setLastSavedAt(new Date().toISOString());
      toast.success('Code saved to MongoDB');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save code.');
    } finally {
      setSaving(false);
    }
  };

  const handleFormat = () => {
    editorRef.current?.getAction('editor.action.formatDocument')?.run();
  };

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(code);
    setCopiedCode(true);
    toast.success('Code copied to clipboard');
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyInviteLink = async () => {
    const link = `${window.location.origin}/rooms/${normalizedRoomCode}`;
    await navigator.clipboard.writeText(link);
    setCopiedLink(true);
    toast.success('Invitation link copied!');
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleDownloadCode = () => {
    const ext = LANGUAGES[language]?.extension || 'txt';
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${normalizedRoomCode.toLowerCase()}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLeaveRoom = async () => {
    try {
      if (socket && normalizedRoomCode) {
        socket.emit('room:leave', { roomId: normalizedRoomCode });
      }
      await api.post(`/rooms/${normalizedRoomCode}/leave`);
      toast.success('Left coding room');
      navigate('/rooms');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to leave room.');
    }
  };

  const handleDeleteRoom = async () => {
    if (!window.confirm(`Permanently delete room "${room?.name}" (${normalizedRoomCode})?`)) return;
    try {
      await api.delete(`/rooms/${room._id}`);
      toast.success('Coding room deleted');
      navigate('/rooms');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete room.');
    }
  };

  const handleChatInputChange = (val) => {
    setChatInput(val);
    if (socket && normalizedRoomCode) {
      socket.emit('typing:start', { roomId: normalizedRoomCode, context: 'chat' });
      clearTimeout(chatTypingTimerRef.current);
      chatTypingTimerRef.current = setTimeout(() => {
        socket.emit('typing:stop', { roomId: normalizedRoomCode, context: 'chat' });
      }, 1200);
    }
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    const content = chatInput.trim();
    if (!content) return;

    setSendingChat(true);
    try {
      if (socket && socket.connected) {
        socket.emit('typing:stop', { roomId: normalizedRoomCode, context: 'chat' });
        socket.emit('chat:send', { roomId: normalizedRoomCode, content }, (ack) => {
          setSendingChat(false);
          if (ack?.ok) {
            setChatInput('');
          } else {
            toast.error(ack?.message || 'Failed to send message');
          }
        });
      } else {
        const { data } = await api.post('/messages', {
          roomId: normalizedRoomCode,
          content,
        });
        setMessages((prev) => [...prev, data.message]);
        setChatInput('');
        setSendingChat(false);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message.');
      setSendingChat(false);
    }
  };

  const getShareableInviteUrl = () =>
    window.location.hostname === 'localhost' && lanIps.length > 0
      ? `${window.location.protocol}//${lanIps[0]}:${window.location.port || '5173'}/rooms/${normalizedRoomCode}`
      : `${window.location.origin}/rooms/${normalizedRoomCode}`;

  const handleInviteDeveloper = async (e) => {
    e.preventDefault();
    if (!inviteIdentifier.trim()) return;
    setInviting(true);
    setPendingInviteEmail('');
    try {
      const { data } = await api.post(`/rooms/${normalizedRoomCode}/invite`, {
        identifier: inviteIdentifier.trim(),
        inviteUrl: getShareableInviteUrl(),
      });
      if (data.pendingEmailInvite && !data.emailSent) {
        toast('Access saved — click "Send via Gmail" below to email the link.', { icon: '✉️' });
        setPendingInviteEmail(data.email);
      } else {
        toast.success(data.message);
        setInviteIdentifier('');
        setShowInviteModal(false);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send invitation.');
    } finally {
      setInviting(false);
    }
  };

  const handleQuickInviteUser = async (dev) => {
    setInviting(true);
    try {
      const { data } = await api.post(`/rooms/${normalizedRoomCode}/invite`, {
        userId: dev._id,
        inviteUrl: getShareableInviteUrl(),
      });
      toast.success(data.message);
      setShowInviteModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send invitation.');
    } finally {
      setInviting(false);
    }
  };

  const buildGmailComposeUrl = (recipientEmail) => {
    const shareUrl = getShareableInviteUrl();
    const subject = `Join my CodeConnect Coding Room: ${room?.name || normalizedRoomCode}`;
    const body = `Hi!\n\nI invited you to collaborate in "${room?.name || 'CodeConnect Room'}" (Room ID: ${normalizedRoomCode}).\n\nOpen this link to join or create your account:\n${shareUrl}\n\nSee you in the editor!`;
    return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      recipientEmail
    )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const buildMailtoUrl = (recipientEmail) => {
    const shareUrl = getShareableInviteUrl();
    const subject = `Join my CodeConnect Coding Room: ${room?.name || normalizedRoomCode}`;
    const body = `Hi!\n\nI invited you to collaborate in "${room?.name || 'CodeConnect Room'}" (Room ID: ${normalizedRoomCode}).\n\nOpen this link to join or create your account:\n${shareUrl}\n\nSee you in the editor!`;
    return `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(body)}`;
  };

  if (loading) {
    return (
      <DashboardLayout fullHeight>
        <LoadingSpinner label="Connecting to collaborative room..." />
      </DashboardLayout>
    );
  }

  const onlineMembers = members.filter((m) => m.status === 'online');
  const editorTypers = Object.values(typingUsers).filter((t) => t.context === 'editor');
  const chatTypers = Object.values(typingUsers).filter((t) => t.context === 'chat');

  return (
    <DashboardLayout fullHeight>
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Room Top Toolbar */}
        <div className="px-4 py-2.5 bg-navy-900 border-b border-navy-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-sm sm:text-base font-bold text-white truncate">
                  {room?.name}
                </h1>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(normalizedRoomCode);
                    toast.success(`Copied Room ID ${normalizedRoomCode}`);
                  }}
                  className="font-mono text-xs px-2 py-0.5 rounded-md bg-violet-600/20 text-violet-300 border border-violet-500/35 hover:bg-violet-600/30"
                  title="Click to copy Room ID"
                >
                  {normalizedRoomCode}
                </button>
                <span
                  className={`cc-badge ${
                    room?.visibility === 'private'
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                      : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  {room?.visibility === 'private' ? (
                    <Lock className="w-3 h-3" />
                  ) : (
                    <Globe className="w-3 h-3" />
                  )}
                  {room?.visibility}
                </span>
                <span
                  className={`cc-badge ${
                    connected
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  }`}
                >
                  {connected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                  {connected ? `${onlineMembers.length} online` : 'Reconnecting'}
                </span>
              </div>

              <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-0.5">
                <span>Creator: {room?.creator?.name}</span>
                {lastSavedAt && (
                  <span>· Saved {new Date(lastSavedAt).toLocaleTimeString()}</span>
                )}
                {editorTypers.length > 0 && (
                  <span className="text-violet-300 font-medium animate-pulse">
                    · {editorTypers.map((t) => t.name).join(', ')} editing...
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={language}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="bg-navy-950 border border-navy-700 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-200 focus:outline-none focus:border-violet-500"
            >
              {LANGUAGE_LIST.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setPlainEditor((prev) => !prev)}
              className={`cc-btn-secondary py-1.5 px-2.5 text-xs ${
                plainEditor ? 'border-violet-500/60 bg-violet-600/20 text-violet-200' : ''
              }`}
              title="Switch between Monaco IDE and Plain Text Code Editor"
            >
              <span>{plainEditor ? 'Monaco IDE' : 'Simple Editor'}</span>
            </button>

            <button type="button" onClick={handleFormat} className="cc-btn-secondary py-1.5 px-2.5 text-xs" title="Format Code">
              <Wand2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Format</span>
            </button>

            <button type="button" onClick={handleCopyCode} className="cc-btn-secondary py-1.5 px-2.5 text-xs" title="Copy Code">
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">Copy</span>
            </button>

            <button type="button" onClick={handleDownloadCode} className="cc-btn-secondary py-1.5 px-2.5 text-xs" title="Download File">
              <Download className="w-3.5 h-3.5" />
            </button>

            <button type="button" onClick={handleCopyInviteLink} className="cc-btn-secondary py-1.5 px-2.5 text-xs" title="Copy Invitation Link">
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <LinkIcon className="w-3.5 h-3.5 text-violet-400" />}
              <span className="hidden md:inline">Invite Link</span>
            </button>

            <button
              type="button"
              onClick={() => setShowInviteModal(true)}
              className="cc-btn-secondary py-1.5 px-2.5 text-xs"
              title="Invite Developer"
            >
              <UserPlus className="w-3.5 h-3.5 text-violet-400" />
            </button>

            <button
              type="button"
              onClick={handleManualSave}
              disabled={saving}
              className="cc-btn-primary py-1.5 px-3 text-xs"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save
            </button>

            <button
              type="button"
              onClick={() => setShowRunner((prev) => !prev)}
              className="cc-btn-secondary py-1.5 px-2.5 text-xs"
              title="Toggle Code Execution Console"
            >
              <Terminal className="w-3.5 h-3.5 text-violet-400" />
            </button>

            <button
              type="button"
              onClick={() => setShowSidebar((prev) => !prev)}
              className="cc-btn-secondary py-1.5 px-2.5 text-xs"
              title="Toggle Chat & Members Panel"
            >
              {showSidebar ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={handleLeaveRoom}
              className="cc-btn-secondary py-1.5 px-2.5 text-xs text-amber-300 border-amber-500/30 hover:bg-amber-500/10"
              title="Leave Room"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>

            {isCreator && (
              <button
                type="button"
                onClick={handleDeleteRoom}
                className="cc-btn-danger py-1.5 px-2.5 text-xs"
                title="Delete Room (Creator only)"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Main Workspace Split */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Left: Monaco Editor + Runner */}
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <div
              className="flex-1 min-h-[240px]"
              onClick={() => {
                if (!plainEditor) editorRef.current?.focus();
              }}
            >
              {plainEditor ? (
                <textarea
                  value={code}
                  onChange={(e) => handleEditorChange(e.target.value)}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  className="w-full h-full min-h-[240px] bg-[#1e1e1e] text-slate-100 font-mono text-sm p-4 resize-none focus:outline-none leading-relaxed"
                  placeholder="Write your code here..."
                />
              ) : (
                <Editor
                  key={normalizedRoomCode || 'room-editor'}
                  height="100%"
                  theme="vs-dark"
                  language={LANGUAGES[language]?.monacoLanguage || 'javascript'}
                  defaultValue={code}
                  onChange={handleEditorChange}
                  onMount={(editor) => {
                    editorRef.current = editor;
                    editor.focus();
                  }}
                  options={{
                    fontSize: prefs.fontSize,
                    tabSize: prefs.tabSize,
                    minimap: { enabled: prefs.minimap },
                    wordWrap: prefs.wordWrap,
                    lineNumbers: 'on',
                    fontFamily: "'JetBrains Mono', monospace",
                    automaticLayout: true,
                    scrollBeyondLastLine: false,
                    padding: { top: 12 },
                    editContext: false,
                  }}
                />
              )}
            </div>

            {showRunner && <CodeExecutionPanel code={code} language={language} compact />}
          </div>

          {/* Right: Collaboration Sidebar (Chat / Members / Activity) */}
          {showSidebar && (
            <aside className="w-full lg:w-80 xl:w-96 border-t lg:border-t-0 lg:border-l border-navy-800 bg-navy-900 flex flex-col h-80 lg:h-auto shrink-0">
              {/* Tabs */}
              <div className="grid grid-cols-3 border-b border-navy-800 bg-navy-950/60">
                <button
                  type="button"
                  onClick={() => setRightTab('chat')}
                  className={`py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                    rightTab === 'chat'
                      ? 'border-violet-500 text-white bg-navy-900'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Chat ({messages.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('members')}
                  className={`py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                    rightTab === 'members'
                      ? 'border-violet-500 text-white bg-navy-900'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  Members ({members.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('activity')}
                  className={`py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
                    rightTab === 'activity'
                      ? 'border-violet-500 text-white bg-navy-900'
                      : 'border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  Activity
                </button>
              </div>

              {/* Tab Content */}
              {rightTab === 'chat' && (
                <div className="flex-1 flex flex-col overflow-hidden">
                  <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
                    {messages.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-center text-xs text-slate-500 px-4">
                        No messages yet. Start discussing the code with your teammates!
                      </div>
                    ) : (
                      messages.map((msg) => {
                        const isMine = (msg.sender?._id || msg.sender) === user?._id;
                        return (
                          <div
                            key={msg._id}
                            className={`flex items-start gap-2 ${isMine ? 'flex-row-reverse' : ''}`}
                          >
                            <Avatar user={msg.sender || { name: msg.senderName }} size="xs" />
                            <div
                              className={`max-w-[82%] rounded-2xl px-3 py-2 text-xs ${
                                isMine
                                  ? 'bg-violet-600/25 border border-violet-500/35 text-slate-100'
                                  : 'bg-navy-800 border border-navy-700 text-slate-200'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-0.5">
                                <span className="font-semibold text-[11px] text-violet-300">
                                  {msg.senderName}
                                </span>
                                <span className="text-[10px] text-slate-500">
                                  {new Date(msg.createdAt).toLocaleTimeString([], {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                              <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {chatTypers.length > 0 && (
                    <div className="px-4 py-1 text-[11px] text-violet-300 italic">
                      {chatTypers.map((t) => t.name).join(', ')} typing...
                    </div>
                  )}

                  <form
                    onSubmit={handleSendChat}
                    className="p-3 border-t border-navy-800 flex items-center gap-2 bg-navy-950/60"
                  >
                    <input
                      type="text"
                      placeholder="Type a message..."
                      value={chatInput}
                      onChange={(e) => handleChatInputChange(e.target.value)}
                      className="cc-input py-2 text-xs"
                    />
                    <button
                      type="submit"
                      disabled={sendingChat || !chatInput.trim()}
                      className="cc-btn-primary p-2"
                    >
                      {sendingChat ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </button>
                  </form>
                </div>
              )}

              {rightTab === 'members' && (
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-400 pb-2 border-b border-navy-800">
                    <span>Connected: {onlineMembers.length}</span>
                    <button
                      type="button"
                      onClick={() => setShowInviteModal(true)}
                      className="text-violet-400 hover:text-violet-300 font-medium inline-flex items-center gap-1"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Invite
                    </button>
                  </div>
                  {members.map((m) => (
                    <div
                      key={m._id || m.user?._id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-navy-950/60 border border-navy-800"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar user={m.user} size="sm" status={m.status} />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">
                            {m.user?.name || 'Developer'}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            @{m.user?.username} ·{' '}
                            <span
                              className={
                                m.status === 'online' ? 'text-emerald-400' : 'text-slate-500'
                              }
                            >
                              {m.status}
                            </span>
                          </p>
                        </div>
                      </div>
                      <span
                        className={`cc-badge text-[10px] ${
                          m.role === 'creator'
                            ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
                            : 'bg-navy-800 text-slate-400'
                        }`}
                      >
                        {m.role}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {rightTab === 'activity' && (
                <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                  {activityHistory.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-6">
                      No room activity recorded yet.
                    </p>
                  ) : (
                    activityHistory.map((item, idx) => (
                      <div
                        key={`${item.timestamp}-${idx}`}
                        className="p-2.5 rounded-xl bg-navy-950/60 border border-navy-800 text-xs"
                      >
                        <p className="text-slate-200">{item.details}</p>
                        <p className="text-[10px] text-slate-500 mt-1">
                          {new Date(item.timestamp).toLocaleString()}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </aside>
          )}
        </div>
      </div>

      {/* Invite Developer Modal */}
      <Modal
        isOpen={showInviteModal}
        onClose={() => {
          setShowInviteModal(false);
          setPendingInviteEmail('');
        }}
        title="Invite Developer to Room"
        subtitle={`Share Room ID ${normalizedRoomCode} or invite via Gmail / username`}
      >
        <div className="space-y-5">
          <div className="p-3.5 rounded-xl bg-navy-950 border border-navy-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] text-slate-400">Invitation Link (Current Host)</p>
                <p className="text-xs font-mono text-violet-300 truncate max-w-[260px]">
                  {`${window.location.origin}/rooms/${normalizedRoomCode}`}
                </p>
              </div>
              <button type="button" onClick={handleCopyInviteLink} className="cc-btn-secondary py-1.5 px-3 text-xs shrink-0">
                Copy Link
              </button>
            </div>

            {window.location.hostname === 'localhost' && lanIps.length > 0 && (
              <div className="pt-2.5 border-t border-navy-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] text-emerald-400 font-medium">
                    Wi-Fi / LAN Link (For friend&apos;s device on same Wi-Fi)
                  </p>
                  <p className="text-xs font-mono text-emerald-300 truncate max-w-[260px]">
                    {`${window.location.protocol}//${lanIps[0]}:${window.location.port || '5173'}/rooms/${normalizedRoomCode}`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const lanLink = `${window.location.protocol}//${lanIps[0]}:${window.location.port || '5173'}/rooms/${normalizedRoomCode}`;
                    await navigator.clipboard.writeText(lanLink);
                    toast.success('Wi-Fi / LAN invitation link copied!');
                  }}
                  className="cc-btn-secondary py-1.5 px-3 text-xs shrink-0 border-emerald-500/30 text-emerald-300"
                >
                  Copy LAN
                </button>
              </div>
            )}
          </div>

          <form onSubmit={handleInviteDeveloper} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Invite by Gmail / Email or Username
              </label>
              <input
                type="text"
                required
                placeholder="e.g. friend@gmail.com or alex_dev"
                value={inviteIdentifier}
                onChange={(e) => {
                  setInviteIdentifier(e.target.value);
                  setPendingInviteEmail('');
                }}
                className="cc-input"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                If they haven&apos;t signed up yet, entering their email saves a pending invite so they get instant access when they register.
              </p>
            </div>

            {pendingInviteEmail && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2.5">
                <p className="text-xs text-amber-200 leading-relaxed">
                  Room access reserved for <span className="font-semibold text-white">{pendingInviteEmail}</span>.
                  Automatic server email isn&apos;t configured yet (no <code className="font-mono text-amber-300">SMTP_USER</code> in <code className="font-mono text-amber-300">backend/.env</code>), so click below to send the email now:
                </p>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={buildGmailComposeUrl(pendingInviteEmail)}
                    target="_blank"
                    rel="noreferrer"
                    className="cc-btn-primary py-1.5 px-3 text-xs inline-flex items-center gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    Send via Gmail
                  </a>
                  <a
                    href={buildMailtoUrl(pendingInviteEmail)}
                    className="cc-btn-secondary py-1.5 px-3 text-xs inline-flex items-center gap-1.5"
                  >
                    Open Email App
                  </a>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowInviteModal(false);
                  setPendingInviteEmail('');
                }}
                className="cc-btn-secondary"
              >
                Close
              </button>
              <button type="submit" disabled={inviting} className="cc-btn-primary">
                {inviting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send Invite'}
              </button>
            </div>
          </form>

          {registeredDevs.length > 0 && (
            <div className="pt-3 border-t border-navy-800 space-y-2">
              <p className="text-xs font-medium text-slate-400">Quick-invite registered developers</p>
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                {registeredDevs.map((dev) => (
                  <div
                    key={dev._id}
                    className="flex items-center justify-between p-2 rounded-xl bg-navy-950/60 border border-navy-800"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar user={dev} size="xs" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-white truncate">{dev.name}</p>
                        <p className="text-[11px] text-slate-400 truncate">@{dev.username}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={inviting}
                      onClick={() => handleQuickInviteUser(dev)}
                      className="cc-btn-secondary py-1 px-2.5 text-[11px]"
                    >
                      Invite
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </DashboardLayout>
  );
};

export default RoomWorkspacePage;
