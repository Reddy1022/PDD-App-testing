import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Y from 'yjs';
import { COLORS, LANGUAGE_LIST } from '../theme/colors';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api, { classifyApiError } from '../services/api';
import {
  applyLocalTextToYDoc,
  applyRemoteYUpdate,
  uint8ToBase64,
} from '../services/yjsSync';
import {
  ConnectionChip,
  PrimaryButton,
  UserAvatar,
} from '../components/CommonUI';

const MONO = Platform.OS === 'android' ? 'monospace' : 'Courier';

export default function RoomWorkspaceScreen({ route, navigation }) {
  const { roomId, roomName } = route.params || {};
  const normalizedRoomCode = String(roomId || '').trim().toUpperCase();
  const { user } = useAuth();
  const { socket, connected, showBanner } = useSocket();

  const [room, setRoom] = useState(null);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [stdin, setStdin] = useState('');
  const [execOutput, setExecOutput] = useState(null);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState('code'); // code | chat | members
  const [messages, setMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [typingUser, setTypingUser] = useState('');
  const [members, setMembers] = useState([]);
  const [remoteCursorInfo, setRemoteCursorInfo] = useState('');

  const [inviteIdentifier, setInviteIdentifier] = useState('');
  const [inviting, setInviting] = useState(false);

  const ydocRef = useRef(null);
  const languageRef = useRef(language);
  const applyingRemoteRef = useRef(false);
  const chatListRef = useRef(null);
  const chatTypingTimerRef = useRef(null);
  const editorTypingTimerRef = useRef(null);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const fetchRoomData = useCallback(async () => {
    if (!normalizedRoomCode) {
      setLoading(false);
      showBanner('Invalid coding room ID.', 'error');
      navigation.goBack();
      return;
    }
    try {
      let roomRes;
      try {
        roomRes = await api.get(`/rooms/${normalizedRoomCode}`);
      } catch (err) {
        if (err?.response?.status === 403) {
          roomRes = await api.post('/rooms/join', { roomId: normalizedRoomCode });
        } else {
          throw err;
        }
      }

      const r = roomRes.data?.room;
      if (!r?.roomId) {
        throw new Error('Coding room data was incomplete.');
      }

      let currentMembers = roomRes.data?.members || [];
      const alreadyMember = currentMembers.some(
        (m) => String(m.user?._id || m.user) === String(user?._id)
      );
      if (!alreadyMember) {
        try {
          const joinRes = await api.post('/rooms/join', { roomId: r.roomId });
          if (Array.isArray(joinRes.data?.members)) {
            currentMembers = joinRes.data.members;
          }
        } catch {
          // Non-fatal: already fetched room payload
        }
      }

      const msgRes = await api.get(`/messages/${r.roomId}`);
      setRoom(r);
      setLanguage(r.language || 'javascript');
      setCode(r.code || '');
      setMembers(currentMembers);
      setMessages(msgRes.data?.messages || []);

      if (!ydocRef.current) {
        ydocRef.current = new Y.Doc();
      }
      if (ydocRef.current.getText('code').toString() !== (r.code || '')) {
        applyLocalTextToYDoc(ydocRef.current, r.code || '', 'bootstrap');
      }
    } catch (err) {
      showBanner(classifyApiError(err, 'Failed to load coding room.').message, 'error');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  }, [normalizedRoomCode, navigation, showBanner, user?._id]);

  useEffect(() => {
    fetchRoomData();
  }, [fetchRoomData]);

  // Attach Yjs CRDT observer & update emitter
  useEffect(() => {
    if (!ydocRef.current) {
      ydocRef.current = new Y.Doc();
    }
    const ydoc = ydocRef.current;

    const onYUpdate = (update, origin) => {
      if (origin === 'remote' || origin === 'bootstrap') return;
      if (socket && socket.connected && normalizedRoomCode) {
        socket.emit('yjs:update', {
          roomId: normalizedRoomCode,
          update: uint8ToBase64(update),
          language: languageRef.current,
        });
      }
    };

    const onYTextObserve = (_event, transaction) => {
      if (transaction?.origin === 'remote') {
        const merged = ydoc.getText('code').toString();
        applyingRemoteRef.current = true;
        setCode(merged);
        applyingRemoteRef.current = false;
      }
    };

    const ytext = ydoc.getText('code');
    ydoc.on('update', onYUpdate);
    ytext.observe(onYTextObserve);

    return () => {
      ydoc.off('update', onYUpdate);
      ytext.unobserve(onYTextObserve);
      ydoc.destroy();
      if (ydocRef.current === ydoc) {
        ydocRef.current = null;
      }
    };
  }, [socket, normalizedRoomCode]);

  useEffect(() => {
    if (!socket || !normalizedRoomCode) return undefined;

    const joinAndSync = () => {
      socket.emit('room:join', { roomId: normalizedRoomCode }, (ack) => {
        if (ack?.ok && ack.yjsState && ydocRef.current) {
          applyRemoteYUpdate(ydocRef.current, ack.yjsState, 'remote');
        }
      });
    };

    joinAndSync();

    const onRoomSync = (payload) => {
      if (payload?.roomId !== normalizedRoomCode) return;
      if (payload.language) setLanguage(payload.language);
      if (Array.isArray(payload.members)) setMembers(payload.members);
      if (payload.yjsState && ydocRef.current) {
        applyRemoteYUpdate(ydocRef.current, payload.yjsState, 'remote');
      } else if (typeof payload.code === 'string') {
        applyingRemoteRef.current = true;
        setCode(payload.code);
        applyingRemoteRef.current = false;
        if (ydocRef.current) applyLocalTextToYDoc(ydocRef.current, payload.code, 'bootstrap');
      }
    };

    const onYjsUpdate = (payload) => {
      if (payload?.roomId !== normalizedRoomCode || !payload.update || !ydocRef.current) return;
      applyRemoteYUpdate(ydocRef.current, payload.update, 'remote');
      if (payload.language) setLanguage(payload.language);
    };

    const onCodeUpdate = (payload) => {
      if (payload?.roomId !== normalizedRoomCode) return;
      if (typeof payload.code === 'string') {
        applyingRemoteRef.current = true;
        setCode(payload.code);
        applyingRemoteRef.current = false;
        if (ydocRef.current && ydocRef.current.getText('code').toString() !== payload.code) {
          applyLocalTextToYDoc(ydocRef.current, payload.code, 'bootstrap');
        }
      }
      if (payload.language) setLanguage(payload.language);
    };

    const onLanguageUpdated = (payload) => {
      if (payload?.roomId !== normalizedRoomCode) return;
      if (payload.language) setLanguage(payload.language);
    };

    const onCodeSaved = (payload) => {
      if (payload?.roomId !== normalizedRoomCode) return;
      if (payload.savedBy && payload.savedBy !== user?.name) {
        showBanner(`${payload.savedBy} saved the room code.`, 'info');
      }
    };

    const onCursorUpdated = (payload) => {
      if (payload?.roomId !== normalizedRoomCode || payload.userId === user?._id) return;
      setRemoteCursorInfo(`${payload.username || payload.name} @ Ln ${payload.line || 1}`);
    };

    const onChatMessage = (msg) => {
      const mRoom = msg?.roomCode || msg?.roomId;
      if (mRoom && mRoom !== normalizedRoomCode) return;
      setMessages((prev) => {
        if (msg?._id && prev.some((m) => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
    };

    const onPresence = (payload) => {
      if (payload?.roomId !== normalizedRoomCode) return;
      if (Array.isArray(payload.members)) setMembers(payload.members);
    };

    const onTypingUpdate = (payload) => {
      if (payload?.roomId !== normalizedRoomCode || payload.userId === user?._id) return;
      if (payload.context === 'chat') {
        setTypingUser(payload.isTyping ? `${payload.name} is typing...` : '');
      }
    };

    const onRoomDeleted = (payload) => {
      if (payload?.roomId !== normalizedRoomCode) return;
      showBanner(`Room deleted by ${payload.deletedBy || 'creator'}`, 'error');
      navigation.goBack();
    };

    socket.on('connect', joinAndSync);
    socket.on('room:sync', onRoomSync);
    socket.on('yjs:update', onYjsUpdate);
    socket.on('code:update', onCodeUpdate);
    socket.on('code:updated', onCodeUpdate);
    socket.on('code:language-updated', onLanguageUpdated);
    socket.on('code:saved', onCodeSaved);
    socket.on('code:cursor-updated', onCursorUpdated);
    socket.on('chat:message', onChatMessage);
    socket.on('message:created', onChatMessage);
    socket.on('room:presence', onPresence);
    socket.on('typing:update', onTypingUpdate);
    socket.on('room:deleted', onRoomDeleted);

    return () => {
      clearTimeout(chatTypingTimerRef.current);
      clearTimeout(editorTypingTimerRef.current);
      socket.emit('room:leave', { roomId: normalizedRoomCode });
      socket.off('connect', joinAndSync);
      socket.off('room:sync', onRoomSync);
      socket.off('yjs:update', onYjsUpdate);
      socket.off('code:update', onCodeUpdate);
      socket.off('code:updated', onCodeUpdate);
      socket.off('code:language-updated', onLanguageUpdated);
      socket.off('code:saved', onCodeSaved);
      socket.off('code:cursor-updated', onCursorUpdated);
      socket.off('chat:message', onChatMessage);
      socket.off('message:created', onChatMessage);
      socket.off('room:presence', onPresence);
      socket.off('typing:update', onTypingUpdate);
      socket.off('room:deleted', onRoomDeleted);
    };
  }, [socket, normalizedRoomCode, user?._id, user?.name, navigation, showBanner]);

  const handleCodeChange = (nextText) => {
    setCode(nextText);
    if (applyingRemoteRef.current) return;
    if (ydocRef.current) {
      applyLocalTextToYDoc(ydocRef.current, nextText, 'local');
    }
    if (socket && socket.connected) {
      socket.emit('typing:start', { roomId: normalizedRoomCode, context: 'editor' });
      clearTimeout(editorTypingTimerRef.current);
      editorTypingTimerRef.current = setTimeout(() => {
        socket.emit('typing:stop', { roomId: normalizedRoomCode, context: 'editor' });
      }, 1200);
    }
  };

  const handleSelectionChange = (e) => {
    const sel = e.nativeEvent?.selection;
    if (socket && socket.connected && sel) {
      const before = code.slice(0, sel.start || 0);
      const lines = before.split('\n');
      socket.emit('code:cursor', {
        roomId: normalizedRoomCode,
        line: lines.length,
        column: (lines[lines.length - 1] || '').length + 1,
        selectionStart: sel.start,
        selectionEnd: sel.end,
      });
    }
  };

  const handleLanguageChange = (nextLang) => {
    setLanguage(nextLang);
    if (socket && socket.connected) {
      socket.emit('code:language-change', { roomId: normalizedRoomCode, language: nextLang });
    }
  };

  const handleSaveRoomCode = async () => {
    setSaving(true);
    try {
      if (socket && socket.connected) {
        socket.emit('code:save', { roomId: normalizedRoomCode, code, language });
      }
      await api.put(`/rooms/${normalizedRoomCode}`, {
        code,
        language,
        manualSave: true,
      });
      showBanner('Room code saved to MongoDB Atlas.', 'success');
    } catch (err) {
      showBanner(classifyApiError(err, 'Could not save room code.').message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRunCode = async () => {
    setRunning(true);
    setExecOutput(null);
    try {
      const res = await api.post('/execute', {
        language,
        sourceCode: code,
        stdin,
      });
      setExecOutput(res.data);
    } catch (err) {
      setExecOutput({
        stderr: classifyApiError(err, 'Execution failed.').message,
        status: 'Error',
      });
    } finally {
      setRunning(false);
    }
  };

  const handleSendChat = async () => {
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    setChatInput('');
    if (socket && socket.connected) {
      socket.emit('typing:stop', { roomId: normalizedRoomCode, context: 'chat' });
      socket.emit('chat:send', { roomId: normalizedRoomCode, content: trimmed }, (ack) => {
        if (!ack?.ok) {
          showBanner(ack?.message || 'Failed to send message.', 'error');
        }
      });
    } else {
      try {
        const res = await api.post('/messages', { roomId: normalizedRoomCode, content: trimmed });
        if (res.data?.message) {
          setMessages((prev) => [...prev, res.data.message]);
        }
      } catch (err) {
        showBanner(classifyApiError(err, 'Failed to send message.').message, 'error');
      }
    }
  };

  const handleInviteDeveloper = async () => {
    if (!inviteIdentifier.trim()) {
      showBanner('Enter an email or username to invite.', 'error');
      return;
    }
    setInviting(true);
    try {
      const res = await api.post(`/rooms/${normalizedRoomCode}/invite`, {
        identifier: inviteIdentifier.trim(),
      });
      setInviteIdentifier('');
      showBanner(res.data?.message || 'Invitation sent.', 'success');
    } catch (err) {
      showBanner(classifyApiError(err, 'Could not send invite.').message, 'error');
    } finally {
      setInviting(false);
    }
  };

  const handleShareLink = async () => {
    try {
      await Share.share({
        message: `Join my CodeConnect coding room "${room?.name || roomName || normalizedRoomCode}"!\nRoom ID: ${normalizedRoomCode}`,
      });
    } catch {
      // cancelled
    }
  };

  const handleLeaveRoom = () => {
    Alert.alert('Leave Room', `Leave ${room?.name || normalizedRoomCode}?`, [
      { text: 'Stay', style: 'cancel' },
      {
        text: 'Leave',
        onPress: async () => {
          try {
            await api.post(`/rooms/${normalizedRoomCode}/leave`);
          } catch {
            // creator remains owner
          }
          navigation.goBack();
        },
      },
    ]);
  };

  const lineCount = Math.max(1, code.split('\n').length);
  const gutterText = Array.from(
    { length: Math.min(lineCount, 200) },
    (_, idx) => String(idx + 1)
  ).join('\n');
  const onlineCount = members.filter((m) => m.status === 'online').length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Room Header kept persistent so Fabric never re-parents index-0 children on load transition */}
      <View style={styles.topBar} collapsable={false}>
        <TouchableOpacity onPress={handleLeaveRoom} style={styles.backBtn}>
          <Text style={styles.backText}>Leave</Text>
        </TouchableOpacity>
        <View style={{ flex: 1, marginHorizontal: 8 }}>
          <Text style={styles.roomTitle} numberOfLines={1}>
            {room?.name || roomName || 'Coding Room'}
          </Text>
          <Text style={styles.roomMeta} numberOfLines={1}>
            ID: {normalizedRoomCode} • {onlineCount || 1} online
            {remoteCursorInfo ? ` • ${remoteCursorInfo}` : ''}
          </Text>
        </View>
        <ConnectionChip connected={connected} />
      </View>

      {loading ? (
        <View key="room-loading-pane" collapsable={false} style={styles.loadingPane}>
          <ActivityIndicator color={COLORS.primary} size="large" />
          <Text style={styles.loadingText}>Loading collaborative workspace...</Text>
        </View>
      ) : (
        <View key={`room-workspace-${normalizedRoomCode}`} collapsable={false} style={styles.flexOne}>
          {/* Workspace Tabs */}
          <View style={styles.tabRow} collapsable={false}>
            {[
              { id: 'code', label: 'Code Editor' },
              { id: 'chat', label: `Chat (${messages.length})` },
              { id: 'members', label: `Members (${members.length})` },
            ].map((tab) => (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabBtn, activeTab === tab.id && styles.tabBtnActive]}
                onPress={() => setActiveTab(tab.id)}
              >
                <Text style={[styles.tabText, activeTab === tab.id && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.flexOne} collapsable={false}>
            {activeTab === 'code' ? (
              <ScrollView
                key={`code-scroll-${normalizedRoomCode}`}
                contentContainerStyle={styles.editorContainer}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
                removeClippedSubviews={false}
              >
                <View collapsable={false} style={{ marginBottom: 10 }}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    removeClippedSubviews={false}
                  >
                    {LANGUAGE_LIST.map((l) => (
                      <TouchableOpacity
                        key={l.id}
                        style={[styles.langChip, language === l.id && styles.langChipActive]}
                        onPress={() => handleLanguageChange(l.id)}
                      >
                        <Text style={[styles.langChipText, language === l.id && styles.langChipTextActive]}>
                          {l.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                <View style={styles.editorBox} collapsable={false}>
                  <View style={styles.gutter} collapsable={false}>
                    <Text style={styles.gutterNum}>{gutterText}</Text>
                  </View>
                  <TextInput
                    key={`room-editor-input-${normalizedRoomCode}`}
                    style={styles.codeInput}
                    multiline
                    textAlignVertical="top"
                    autoCapitalize="none"
                    autoCorrect={false}
                    spellCheck={false}
                    value={code}
                    onChangeText={handleCodeChange}
                    onSelectionChange={handleSelectionChange}
                    placeholder="// Start typing collaborative code..."
                    placeholderTextColor={COLORS.textDim}
                  />
                </View>

                <Text style={styles.subLabel}>Program Input (stdin)</Text>
                <TextInput
                  style={styles.stdinInput}
                  multiline
                  value={stdin}
                  onChangeText={setStdin}
                  placeholder="Custom input lines..."
                  placeholderTextColor={COLORS.textDim}
                />

                <View style={styles.actionRow} collapsable={false}>
                  <TouchableOpacity style={styles.saveCodeBtn} onPress={handleSaveRoomCode} disabled={saving}>
                    <Text style={styles.saveCodeText}>{saving ? 'Saving...' : 'Save Code'}</Text>
                  </TouchableOpacity>
                  <PrimaryButton title="Run Code" loading={running} onPress={handleRunCode} style={{ flex: 1 }} />
                </View>

                {execOutput ? (
                  <View style={styles.outputCard} collapsable={false}>
                    <Text style={styles.outputTitle}>
                      Output ({execOutput.status?.description || execOutput.status || 'Completed'})
                    </Text>
                    {execOutput.stdout ? <Text style={styles.stdout}>{execOutput.stdout}</Text> : null}
                    {execOutput.compileOutput ? (
                      <Text style={styles.stderr}>Compile Error:{'\n'}{execOutput.compileOutput}</Text>
                    ) : null}
                    {execOutput.stderr ? <Text style={styles.stderr}>{execOutput.stderr}</Text> : null}
                  </View>
                ) : null}
              </ScrollView>
            ) : null}

            {activeTab === 'chat' ? (
              <KeyboardAvoidingView
                key={`chat-pane-${normalizedRoomCode}`}
                collapsable={false}
                style={styles.flexOne}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={90}
              >
                <FlatList
                  ref={chatListRef}
                  data={messages}
                  removeClippedSubviews={false}
                  keyExtractor={(item, idx) => (item._id ? String(item._id) : `msg-${idx}`)}
                  onContentSizeChange={() => chatListRef.current?.scrollToEnd({ animated: true })}
                  contentContainerStyle={styles.chatList}
                  ListEmptyComponent={
                    <Text style={styles.emptyChat}>No messages yet. Say hello to collaborators!</Text>
                  }
                  renderItem={({ item }) => {
                    const senderId = item.sender?._id || item.sender;
                    const mine = user?._id && String(senderId) === String(user._id);
                    return (
                      <View style={[styles.msgBubble, mine ? styles.msgMine : styles.msgOther]}>
                        <Text style={styles.msgAuthor}>
                          {item.senderName || item.sender?.name || item.sender?.username || 'Developer'}
                        </Text>
                        <Text style={styles.msgBody}>{item.content}</Text>
                        <Text style={styles.msgTime}>
                          {item.createdAt
                            ? new Date(item.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : ''}
                        </Text>
                      </View>
                    );
                  }}
                />
                {typingUser ? <Text style={styles.typingHint}>{typingUser}</Text> : null}
                <View style={styles.chatInputBar} collapsable={false}>
                  <TextInput
                    style={styles.chatInput}
                    placeholder="Message collaborators..."
                    placeholderTextColor={COLORS.textDim}
                    value={chatInput}
                    onChangeText={(txt) => {
                      setChatInput(txt);
                      if (socket && socket.connected) {
                        socket.emit('typing:start', { roomId: normalizedRoomCode, context: 'chat' });
                        clearTimeout(chatTypingTimerRef.current);
                        chatTypingTimerRef.current = setTimeout(() => {
                          socket.emit('typing:stop', { roomId: normalizedRoomCode, context: 'chat' });
                        }, 1200);
                      }
                    }}
                  />
                  <TouchableOpacity style={styles.sendBtn} onPress={handleSendChat}>
                    <Text style={styles.sendBtnText}>Send</Text>
                  </TouchableOpacity>
                </View>
              </KeyboardAvoidingView>
            ) : null}

            {activeTab === 'members' ? (
              <ScrollView
                key={`members-pane-${normalizedRoomCode}`}
                contentContainerStyle={styles.membersContainer}
                removeClippedSubviews={false}
              >
                <View style={styles.inviteCard} collapsable={false}>
                  <Text style={styles.inviteTitle}>Invite Developer</Text>
                  <Text style={styles.inviteSub}>Room ID: {normalizedRoomCode}</Text>
                  <TextInput
                    style={styles.inviteInput}
                    placeholder="Email or username"
                    placeholderTextColor={COLORS.textDim}
                    autoCapitalize="none"
                    value={inviteIdentifier}
                    onChangeText={setInviteIdentifier}
                  />
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TouchableOpacity style={styles.shareBtn} onPress={handleShareLink}>
                      <Text style={styles.shareBtnText}>Share Room ID</Text>
                    </TouchableOpacity>
                    <PrimaryButton
                      title="Send Invite"
                      loading={inviting}
                      onPress={handleInviteDeveloper}
                      style={{ flex: 1 }}
                    />
                  </View>
                </View>

                <Text style={styles.subLabel}>Room Collaborators ({members.length})</Text>
                {members.map((m, idx) => {
                  const memberUser = m.user || {};
                  const isOnline = m.status === 'online';
                  const memberKey = String(memberUser._id || m._id || `idx-${idx}`);
                  return (
                    <View key={memberKey} style={styles.memberRow}>
                      <UserAvatar name={memberUser.name || memberUser.username} size={38} online={isOnline} />
                      <View style={{ marginLeft: 12 }}>
                        <Text style={styles.memberName}>{memberUser.name || memberUser.username}</Text>
                        <Text style={[styles.memberUser, { color: isOnline ? COLORS.emerald : COLORS.textDim }]}>
                          @{memberUser.username} • {m.role || 'member'} • {isOnline ? 'Online' : 'Offline'}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            ) : null}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.bg },
  flexOne: { flex: 1 },
  loadingPane: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: COLORS.textMuted, fontSize: 13 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.roseSoft,
  },
  backText: { color: COLORS.rose, fontWeight: '700', fontSize: 12 },
  roomTitle: { color: COLORS.text, fontSize: 15, fontWeight: '800' },
  roomMeta: { color: COLORS.textMuted, fontSize: 11, marginTop: 2 },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabBtn: { flex: 1, paddingVertical: 11, alignItems: 'center' },
  tabBtnActive: { borderBottomWidth: 2, borderBottomColor: COLORS.primary },
  tabText: { color: COLORS.textMuted, fontSize: 13, fontWeight: '700' },
  tabTextActive: { color: COLORS.primary },
  editorContainer: { padding: 12, paddingBottom: 40 },
  langChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  langChipActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  langChipText: { color: COLORS.textMuted, fontSize: 11, fontWeight: '700' },
  langChipTextActive: { color: COLORS.primary },
  editorBox: {
    flexDirection: 'row',
    backgroundColor: '#050816',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    minHeight: 260,
    overflow: 'hidden',
    marginBottom: 12,
  },
  gutter: {
    width: 34,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#0A0F24',
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  gutterNum: { color: COLORS.textDim, fontFamily: MONO, fontSize: 11, lineHeight: 20 },
  codeInput: {
    flex: 1,
    padding: 12,
    color: '#E2E8F0',
    fontFamily: MONO,
    fontSize: 13,
    lineHeight: 20,
  },
  subLabel: { color: COLORS.textMuted, fontSize: 12, fontWeight: '700', marginBottom: 6 },
  stdinInput: {
    minHeight: 54,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 10,
    color: COLORS.text,
    fontFamily: MONO,
    fontSize: 12,
    marginBottom: 12,
  },
  actionRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  saveCodeBtn: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  saveCodeText: { color: COLORS.text, fontWeight: '700', fontSize: 14 },
  outputCard: {
    backgroundColor: '#050814',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 14,
  },
  outputTitle: { color: COLORS.sky, fontSize: 13, fontWeight: '700', marginBottom: 6 },
  stdout: { color: COLORS.emerald, fontFamily: MONO, fontSize: 12 },
  stderr: { color: COLORS.rose, fontFamily: MONO, fontSize: 12, marginTop: 4 },
  chatList: { padding: 14, paddingBottom: 20 },
  emptyChat: { color: COLORS.textMuted, textAlign: 'center', marginTop: 40, fontSize: 13 },
  msgBubble: { maxWidth: '82%', padding: 11, borderRadius: 14, marginBottom: 10 },
  msgMine: { alignSelf: 'flex-end', backgroundColor: COLORS.primary },
  msgOther: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  msgAuthor: { color: 'rgba(255,255,255,0.75)', fontSize: 11, fontWeight: '700', marginBottom: 3 },
  msgBody: { color: COLORS.white, fontSize: 14 },
  msgTime: { color: 'rgba(255,255,255,0.6)', fontSize: 10, marginTop: 4, textAlign: 'right' },
  typingHint: { color: COLORS.primary, fontSize: 12, paddingHorizontal: 14, paddingBottom: 6 },
  chatInputBar: {
    flexDirection: 'row',
    padding: 10,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 8,
  },
  chatInput: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: COLORS.text,
    fontSize: 14,
  },
  sendBtn: { backgroundColor: COLORS.primary, borderRadius: 12, paddingHorizontal: 18, justifyContent: 'center' },
  sendBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 14 },
  membersContainer: { padding: 14, paddingBottom: 40 },
  inviteCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 16,
    marginBottom: 18,
  },
  inviteTitle: { color: COLORS.text, fontSize: 16, fontWeight: '800' },
  inviteSub: { color: COLORS.textMuted, fontSize: 12, marginTop: 2, marginBottom: 10 },
  inviteInput: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.text,
    marginBottom: 10,
  },
  shareBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  shareBtnText: { color: COLORS.textMuted, fontWeight: '700', fontSize: 13 },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  memberName: { color: COLORS.text, fontSize: 14, fontWeight: '700' },
  memberUser: { fontSize: 12, marginTop: 2 },
});
