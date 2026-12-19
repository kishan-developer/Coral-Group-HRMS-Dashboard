'use client';

import { useState, useEffect, useCallback } from 'react';
import { MessageSquare, Send, Search, CheckCircle2, AlertCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import axiosInstance from '@/lib/axiosInstance';

interface Message {
  id?: string;
  _id?: string;
  sender: 'User' | 'Agent' | string;
  message: string;
  timestamp?: string;
  createdAt?: string;
}

interface ChatSession {
  _id: string;
  id: string;
  sessionId?: string;
  userId?: string;
  userName: string;
  status: 'Active' | 'Waiting' | 'Closed' | string;
  messages: Message[];
  lastMessage?: string;
  lastMessageTime?: string;
}

export default function LiveChatPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [chats, setChats] = useState<ChatSession[]>([]);
  const [selectedChat, setSelectedChat] = useState<ChatSession | null>(null);
  const [messageInput, setMessageInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'info' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const formatChat = (item: any): ChatSession => ({
    _id: item._id,
    id: item._id,
    sessionId: item.sessionId,
    userId:
      item.userId?.employeeId ||
      item.userId?._id ||
      (typeof item.userId === 'string' ? item.userId : '—'),
    userName:
      item.userName ||
      (item.userId?.firstName
        ? `${item.userId.firstName} ${item.userId.lastName || ''}`.trim()
        : 'User'),
    status: item.status || 'Waiting',
    messages: (item.messages || []).map((m: any) => ({
      id: m._id || m.id,
      sender: m.sender || 'User',
      message: m.message,
      timestamp: m.timestamp
        ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : m.createdAt
        ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : '',
    })),
    lastMessage:
      item.messages?.length > 0
        ? item.messages[item.messages.length - 1].message
        : 'No messages yet',
    lastMessageTime: item.updatedAt
      ? new Date(item.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '',
  });

  const fetchLiveChats = useCallback(async () => {
    setLoading(true);
    try {
      const response = await axiosInstance.get('/support/live-chat');
      const data = response.data;
      if (data?.success && Array.isArray(data.data)) {
        const formatted: ChatSession[] = data.data.map(formatChat);
        setChats(formatted);
        setSelectedChat((prev) => {
          if (formatted.length === 0) return null;
          if (prev) {
            return formatted.find((c) => c._id === prev._id) || formatted[0];
          }
          return formatted[0];
        });
      } else {
        setChats([]);
        setSelectedChat(null);
      }
    } catch (error) {
      console.error('Failed to fetch live chats:', error);
      setChats([]);
      setSelectedChat(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveChats();
  }, [fetchLiveChats]);

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !selectedChat || sending) return;

    const text = messageInput.trim();
    setSending(true);
    try {
      const response = await axiosInstance.post(`/support/live-chat/${selectedChat._id}/messages`, {
        sender: 'Agent',
        message: text,
      });
      if (response.data?.success) {
        setMessageInput('');
        const newMsg: Message = {
          id: `msg-${Date.now()}`,
          sender: 'Agent',
          message: text,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setChats((prev) =>
          prev.map((c) =>
            c._id === selectedChat._id
              ? {
                  ...c,
                  messages: [...c.messages, newMsg],
                  lastMessage: text,
                  lastMessageTime: newMsg.timestamp,
                }
              : c
          )
        );
        setSelectedChat((prev) =>
          prev && prev._id === selectedChat._id
            ? { ...prev, messages: [...prev.messages, newMsg], lastMessage: text }
            : prev
        );
        showToast('Reply dispatched to live session', 'success');
      } else {
        showToast(response.data?.message || 'Failed to send message', 'error');
      }
    } catch (error: any) {
      console.error('Failed to send chat message:', error);
      showToast(
        error?.response?.data?.error?.message ||
          error?.response?.data?.message ||
          'Failed to send chat message',
        'error'
      );
    } finally {
      setSending(false);
    }
  };

  const handleCloseSession = async (chat: ChatSession) => {
    try {
      const response = await axiosInstance.put(`/support/live-chat/${chat._id}/status`, {
        status: 'Closed',
      });
      if (response.data?.success) {
        setChats((prev) =>
          prev.map((c) => (c._id === chat._id ? { ...c, status: 'Closed' } : c))
        );
        setSelectedChat((prev) =>
          prev && prev._id === chat._id ? { ...prev, status: 'Closed' } : prev
        );
        showToast('Chat session closed', 'info');
      } else {
        showToast(response.data?.message || 'Failed to close chat session', 'error');
      }
    } catch (error: any) {
      console.error('Failed to close chat session:', error);
      showToast(
        error?.response?.data?.error?.message ||
          error?.response?.data?.message ||
          'Failed to close chat session',
        'error'
      );
    }
  };

  const filteredChats = chats.filter((chat) => {
    const matchesSearch =
      chat.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (chat.sessionId || chat.id).toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || chat.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const currentChat = selectedChat && filteredChats.some((c) => c._id === selectedChat._id)
    ? selectedChat
    : filteredChats[0] || null;

  return (
    <div className="space-y-6 font-sans">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-white font-medium flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-[#94cb3d]'
              : toast.type === 'error'
              ? 'bg-red-600'
              : 'bg-zinc-800'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4" />
          ) : (
            <CheckCircle2 className="h-4 w-4" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-zinc-900 p-6 rounded-lg border border-zinc-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-medium text-zinc-900 dark:text-zinc-50 tracking-tight flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-[#94cb3d]" />
              Support Live Chat Queue Command Center
            </h1>
            <Badge variant="brand">{chats.length} Sessions</Badge>
          </div>
          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400 mt-1">
            Dispatch instant messaging responses, assist active employee sessions, and resolve tickets live.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="flex items-center gap-2 text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-lg">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            Helpdesk Online
          </span>
        </div>
      </div>

      {/* Main Chat Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-h-[580px]">
        {/* Chat List */}
        <Card className="rounded-lg">
          <CardContent className="p-4 flex flex-col h-full space-y-4">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <Input
                type="text"
                placeholder="Search active live chat sessions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 rounded-lg text-xs font-medium"
              />
            </div>

            <div className="flex gap-1.5">
              {['All', 'Active', 'Waiting', 'Closed'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`text-xs px-3 py-1 rounded-lg font-medium border transition-colors cursor-pointer ${
                    statusFilter === st
                      ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900'
                      : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2">
              {loading ? (
                <div className="py-12 text-center text-xs text-zinc-500">
                  Loading live chat sessions...
                </div>
              ) : filteredChats.length === 0 ? (
                <div className="py-12 text-center text-xs text-zinc-500">
                  <MessageSquare className="h-8 w-8 text-zinc-300 dark:text-zinc-700 mx-auto mb-2" />
                  <p>No live chat sessions found</p>
                </div>
              ) : (
                filteredChats.map((chat) => (
                  <div
                    key={chat._id}
                    onClick={() => setSelectedChat(chat)}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      currentChat?._id === chat._id
                        ? 'bg-[#94cb3d]/10 border-[#94cb3d]'
                        : 'bg-white dark:bg-zinc-900 border-zinc-200/80 dark:border-zinc-800 hover:bg-zinc-50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-8 w-8 rounded-full bg-[#94cb3d]/15 border border-[#94cb3d]/30 font-bold text-xs text-[#94cb3d] flex items-center justify-center shrink-0">
                        {chat.userName[0]?.toUpperCase() || 'U'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-zinc-900 dark:text-zinc-50">
                            {chat.userName}
                          </span>
                          <Badge
                            variant={
                              chat.status === 'Active'
                                ? 'success'
                                : chat.status === 'Waiting'
                                ? 'brand'
                                : 'secondary'
                            }
                            className="text-[9px] uppercase font-bold"
                          >
                            {chat.status}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-zinc-500 truncate mt-0.5">{chat.lastMessage}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Live Messaging Window */}
        <Card className="lg:col-span-2 rounded-lg flex flex-col">
          {currentChat ? (
            <CardContent className="p-0 flex flex-col h-full justify-between">
              {/* Window Header */}
              <div className="p-4 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-900/50">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-[#94cb3d]/15 border border-[#94cb3d]/30 font-bold text-xs text-[#94cb3d] flex items-center justify-center shrink-0">
                    {currentChat.userName[0]?.toUpperCase() || 'U'}
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-zinc-900 dark:text-zinc-50">
                      {currentChat.userName}
                    </h3>
                    <span className="text-[10px] font-mono text-zinc-500">
                      {currentChat.sessionId || currentChat.userId} • {currentChat.status}
                    </span>
                  </div>
                </div>

                {currentChat.status !== 'Closed' && (
                  <Button
                    onClick={() => handleCloseSession(currentChat)}
                    variant="outline"
                    size="sm"
                    className="text-xs text-red-600 hover:text-red-700 hover:bg-red-50"
                  >
                    End Chat Session
                  </Button>
                )}
              </div>

              {/* Message Feed */}
              <div className="p-4 flex-1 overflow-y-auto space-y-3 min-h-[320px]">
                {currentChat.messages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-zinc-400">
                    No messages in this session yet.
                  </div>
                ) : (
                  currentChat.messages.map((msg, idx) => (
                    <div
                      key={msg.id || idx}
                      className={`flex ${msg.sender === 'Agent' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-xl p-3 text-xs ${
                          msg.sender === 'Agent'
                            ? 'bg-[#94cb3d] text-white shadow-xs'
                            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 border border-zinc-200 dark:border-zinc-700'
                        }`}
                      >
                        <p className="font-medium">{msg.message}</p>
                        {msg.timestamp && (
                          <span
                            className={`block text-[9px] mt-1 text-right ${
                              msg.sender === 'Agent' ? 'text-white/80' : 'text-zinc-400'
                            }`}
                          >
                            {msg.timestamp}
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Input Area */}
              <div className="p-4 border-t border-zinc-200/80 dark:border-zinc-800 flex gap-2">
                <Input
                  type="text"
                  placeholder={
                    currentChat.status === 'Closed'
                      ? 'Session is closed'
                      : 'Type your support response...'
                  }
                  disabled={currentChat.status === 'Closed' || sending}
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  className="rounded-lg text-xs font-medium"
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={currentChat.status === 'Closed' || sending}
                  className="bg-[#94cb3d] text-white hover:bg-[#82b632]"
                >
                  <Send className="h-4 w-4 mr-1" />
                  Send
                </Button>
              </div>
            </CardContent>
          ) : (
            <div className="p-12 flex flex-col items-center justify-center flex-1 text-center text-xs text-zinc-500">
              <MessageSquare className="h-10 w-10 text-zinc-300 dark:text-zinc-700 mb-3" />
              <p>
                {loading
                  ? 'Loading live chat sessions...'
                  : 'No live chat session selected. Active employee chats will appear here.'}
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
