"use client";

import { useEffect, useRef, useState } from "react";
import { Client } from "@stomp/stompjs";
import {
  BarChart3,
  Bot,
  Loader2,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Send,
  Settings,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  User as UserIcon,
  Wifi,
} from "lucide-react";
import { AdminDialog } from "@/components/AdminDialog";
import { AuthView } from "@/components/AuthView";
import { SettingsDialog, applyThemeOverride } from "@/components/SettingsDialog";
import { api, WS_URL } from "@/services/api";
import {
  AuthResponse,
  ChatCategory,
  ChatResponse,
  Conversation,
  MessageDto,
  UserDto,
} from "@/types/chat";

export default function HomePage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserDto | null>(null);
  const [booting, setBooting] = useState(true);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MessageDto[]>([]);
  const [category, setCategory] = useState<ChatCategory>("CASUAL");
  const [transport, setTransport] = useState<"sse" | "ws">("sse");
  const [wsConnected, setWsConnected] = useState(false);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  const stompRef = useRef<Client | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Restore session from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("jwt_token");
    if (!saved) {
      setBooting(false);
      return;
    }
    api
      .me(saved)
      .then((u) => {
        setToken(saved);
        setUser(u);
        setCategory(u.preferences.defaultCategory);
        applyThemeOverride(u.preferences.theme);
        return api.listConversations(saved);
      })
      .then((convs) => setConversations(convs))
      .catch(() => {
        localStorage.removeItem("jwt_token");
      })
      .finally(() => setBooting(false));
  }, []);

  // Connect STOMP WebSocket when authenticated
  useEffect(() => {
    if (!token) return;
    const client = new Client({
      brokerURL: WS_URL,
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 5000,
      onConnect: () => {
        setWsConnected(true);
        client.subscribe("/user/queue/reply", (frame) => {
          const res: ChatResponse = JSON.parse(frame.body);
          setActiveConvId(res.conversationId);
          setMessages((prev) => {
            const withoutTemp = prev.filter((m) => !m.id.startsWith("temp-"));
            return [...withoutTemp, res.userMessage, res.aiMessage];
          });
          setSending(false);
          api.listConversations(token).then(setConversations).catch(() => {});
        });
      },
      onDisconnect: () => setWsConnected(false),
      onStompError: () => setWsConnected(false),
    });
    client.activate();
    stompRef.current = client;
    return () => {
      client.deactivate();
      stompRef.current = null;
      setWsConnected(false);
    };
  }, [token]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  function handleAuthSuccess(auth: AuthResponse) {
    localStorage.setItem("jwt_token", auth.token);
    setToken(auth.token);
    setUser(auth.user);
    setCategory(auth.user.preferences.defaultCategory);
    applyThemeOverride(auth.user.preferences.theme);
    api.listConversations(auth.token).then(setConversations).catch(() => {});
  }

  function handleLogout() {
    localStorage.removeItem("jwt_token");
    setToken(null);
    setUser(null);
    setConversations([]);
    setMessages([]);
    setActiveConvId(null);
  }

  async function selectConversation(id: string) {
    if (!token) return;
    setActiveConvId(id);
    setError(null);
    try {
      const msgs = await api.getMessages(token, id);
      setMessages(msgs);
      const found = conversations.find((c) => c.id === id);
      if (found) setCategory(found.category);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load messages");
    }
  }

  async function handleDeleteConversation(e: React.MouseEvent, id: string) {
    e.stopPropagation();
    if (!token) return;
    try {
      await api.deleteConversation(token, id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeConvId === id) {
        setActiveConvId(null);
        setMessages([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete");
    }
  }

  function startNewChat() {
    setActiveConvId(null);
    setMessages([]);
    setError(null);
    if (user) setCategory(user.preferences.defaultCategory);
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !input.trim() || sending) return;

    const prompt = input.trim();
    setInput("");
    setError(null);
    setSending(true);

    const tempUserId = `temp-user-${Date.now()}`;
    const tempAiId = `temp-ai-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      {
        id: tempUserId,
        conversationId: activeConvId ?? "",
        sender: "USER",
        content: prompt,
        rating: null,
        feedbackText: null,
        responseTimeMs: null,
        createdAt: new Date().toISOString(),
      },
    ]);

    if (transport === "ws" && stompRef.current?.connected) {
      stompRef.current.publish({
        destination: "/app/chat.send",
        body: JSON.stringify({
          conversationId: activeConvId,
          message: prompt,
          category,
        }),
      });
      return;
    }

    // Default: SSE streaming from Spring Boot
    let finalMeta: ChatResponse | null = null;
    try {
      await api.streamChat(
        token,
        { conversationId: activeConvId ?? undefined, message: prompt, category },
        {
          onMeta: (meta) => {
            finalMeta = meta;
            setActiveConvId(meta.conversationId);
            setMessages((prev) => [
              ...prev.filter((m) => m.id !== tempUserId),
              meta.userMessage,
              { ...meta.aiMessage, id: tempAiId, content: "" },
            ]);
          },
          onToken: (chunk) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === tempAiId ? { ...m, content: m.content + chunk } : m
              )
            );
          },
          onDone: () => {
            if (finalMeta) {
              const savedAi = finalMeta.aiMessage;
              setMessages((prev) =>
                prev.map((m) => (m.id === tempAiId ? savedAi : m))
              );
            }
          },
        }
      );
      api.listConversations(token).then(setConversations).catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message");
    } finally {
      setSending(false);
    }
  }

  async function handleRate(messageId: string, rating: "UP" | "DOWN") {
    if (!token || messageId.startsWith("temp-")) return;
    try {
      const updated = await api.rateMessage(token, messageId, rating);
      setMessages((prev) => prev.map((m) => (m.id === messageId ? updated : m)));
    } catch {}
  }

  if (booting) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
      </div>
    );
  }

  if (!token || !user) {
    return <AuthView onSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Sidebar */}
      {sidebarOpen && (
        <aside
          className="w-72 shrink-0 border-r flex flex-col"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-color)",
          }}
        >
          <div className="p-4 border-b flex items-center justify-between" style={{ borderColor: "var(--border-color)" }}>
            <div className="flex items-center gap-2 font-bold">
              <Bot className="w-5 h-5 text-blue-500" />
              <span className="truncate">{user.preferences.chatbotName}</span>
            </div>
            <button
              type="button"
              onClick={startNewChat}
              className="p-2 rounded-lg text-white hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
              title="New Chat"
              aria-label="New Chat"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {conversations.length === 0 ? (
              <p className="text-xs p-3 text-center" style={{ color: "var(--text-muted)" }}>
                No conversations yet. Start chatting!
              </p>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => selectConversation(conv.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && selectConversation(conv.id)}
                  className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer text-sm transition ${
                    activeConvId === conv.id ? "font-medium" : "opacity-80 hover:opacity-100"
                  }`}
                  style={
                    activeConvId === conv.id
                      ? { backgroundColor: "var(--bg-muted)" }
                      : undefined
                  }
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <MessageSquare className="w-4 h-4 shrink-0 opacity-60" />
                    <span className="truncate">{conv.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteConversation(e, conv.id)}
                    aria-label="Delete conversation"
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="p-3 border-t text-xs flex items-center justify-between" style={{ borderColor: "var(--border-color)" }}>
            <div className="truncate">
              <div className="font-semibold truncate">{user.name}</div>
              <div style={{ color: "var(--text-muted)" }}>{user.role}</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-lg hover:text-red-500"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </aside>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header
          className="h-14 shrink-0 border-b px-4 flex items-center justify-between gap-3"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-color)",
          }}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle sidebar"
              className="p-2 rounded-lg hover:opacity-80"
              style={{ backgroundColor: "var(--bg-muted)" }}
            >
              <Menu className="w-4 h-4" />
            </button>

            <select
              aria-label="Chat category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ChatCategory)}
              className="text-xs font-medium px-2.5 py-1.5 rounded-lg border outline-none"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-color)",
              }}
            >
              <option value="CASUAL">Casual</option>
              <option value="PROFESSIONAL">Professional</option>
              <option value="CREATIVE">Creative</option>
            </select>

            <button
              type="button"
              onClick={() => setTransport((t) => (t === "sse" ? "ws" : "sse"))}
              className="text-xs px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-color)",
              }}
              title="Switch between SSE Streaming and WebSocket STOMP"
            >
              <Wifi className={`w-3.5 h-3.5 ${wsConnected ? "text-emerald-500" : "text-amber-500"}`} />
              {transport === "sse" ? "SSE Stream" : "WebSocket STOMP"}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {user.role === "ADMIN" && (
              <button
                type="button"
                onClick={() => setAdminOpen(true)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5"
                style={{ backgroundColor: "var(--bg-muted)" }}
              >
                <BarChart3 className="w-4 h-4 text-blue-500" />
                Analytics
              </button>
            )}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings"
              className="p-2 rounded-lg hover:opacity-80"
              style={{ backgroundColor: "var(--bg-muted)" }}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-white mb-4"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <Bot className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold mb-1">
                Hi {user.name}, I&apos;m {user.preferences.chatbotName}
              </h2>
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                Ask me anything! Messages are persisted in MongoDB and delivered in real time via Spring Boot.
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 max-w-3xl mx-auto ${
                msg.sender === "USER" ? "justify-end" : "justify-start"
              }`}
            >
              {msg.sender === "AI" && (
                <div
                  className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-white mt-1"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap max-w-[82%] ${
                  msg.sender === "USER" ? "text-white" : "border"
                }`}
                style={
                  msg.sender === "USER"
                    ? { backgroundColor: "var(--accent)" }
                    : {
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-color)",
                      }
                }
              >
                <div>{msg.content}</div>

                {msg.sender === "AI" && !msg.id.startsWith("temp-") && (
                  <div className="flex items-center gap-2 mt-2 pt-2 border-t text-xs" style={{ borderColor: "var(--border-color)", color: "var(--text-muted)" }}>
                    <button
                      type="button"
                      onClick={() => handleRate(msg.id, "UP")}
                      aria-label="Thumbs up"
                      className={`p-1 rounded hover:text-emerald-500 ${
                        msg.rating === "UP" ? "text-emerald-500" : ""
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRate(msg.id, "DOWN")}
                      aria-label="Thumbs down"
                      className={`p-1 rounded hover:text-red-500 ${
                        msg.rating === "DOWN" ? "text-red-500" : ""
                      }`}
                    >
                      <ThumbsDown className="w-3.5 h-3.5" />
                    </button>
                    {msg.responseTimeMs !== null && (
                      <span className="ml-auto">{msg.responseTimeMs} ms</span>
                    )}
                  </div>
                )}
              </div>

              {msg.sender === "USER" && (
                <div
                  className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center mt-1"
                  style={{ backgroundColor: "var(--bg-muted)" }}
                >
                  <UserIcon className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2 max-w-3xl mx-auto text-sm" style={{ color: "var(--text-muted)" }}>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{user.preferences.chatbotName} is thinking...</span>
            </div>
          )}

          {error && (
            <div className="max-w-3xl mx-auto text-sm text-red-500 bg-red-500/10 px-4 py-2.5 rounded-xl">
              {error}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Bar */}
        <form
          onSubmit={handleSend}
          className="p-4 border-t"
          style={{
            backgroundColor: "var(--bg-surface)",
            borderColor: "var(--border-color)",
          }}
        >
          <div className="max-w-3xl mx-auto flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Message ${user.preferences.chatbotName}...`}
              className="flex-1 px-4 py-3 rounded-xl border outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              style={{
                backgroundColor: "var(--bg-canvas)",
                borderColor: "var(--border-color)",
              }}
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="px-4 py-3 rounded-xl text-white flex items-center gap-2 font-medium text-sm disabled:opacity-50"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      </div>

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        token={token}
        user={user}
        onUpdated={(u) => setUser(u)}
      />

      {user.role === "ADMIN" && (
        <AdminDialog
          open={adminOpen}
          onClose={() => setAdminOpen(false)}
          token={token}
        />
      )}
    </div>
  );
}
