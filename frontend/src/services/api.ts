import {
  AnalyticsResponse,
  AuthResponse,
  ChatCategory,
  ChatResponse,
  Conversation,
  MessageDto,
  ThemeMode,
  UserDto,
} from "@/types/chat";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8080/ws";

function authHeaders(token: string | null): HeadersInit {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || `Request failed (${res.status})`);
  }
  return res.json();
}

export const api = {
  async register(name: string, email: string, password: string): Promise<AuthResponse> {
    const res = await fetch(`${API_URL}/api/auth/register`, {
      method: "POST",
      headers: authHeaders(null),
      body: JSON.stringify({ name, email, password }),
    });
    return handleJson<AuthResponse>(res);
  },

  async login(email: string, password: string): Promise<AuthResponse> {
    const res = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      headers: authHeaders(null),
      body: JSON.stringify({ email, password }),
    });
    return handleJson<AuthResponse>(res);
  },

  async me(token: string): Promise<UserDto> {
    const res = await fetch(`${API_URL}/api/auth/me`, {
      headers: authHeaders(token),
    });
    return handleJson<UserDto>(res);
  },

  async listConversations(token: string): Promise<Conversation[]> {
    const res = await fetch(`${API_URL}/api/conversations`, {
      headers: authHeaders(token),
    });
    return handleJson<Conversation[]>(res);
  },

  async getMessages(token: string, conversationId: string): Promise<MessageDto[]> {
    const res = await fetch(`${API_URL}/api/conversations/${conversationId}/messages`, {
      headers: authHeaders(token),
    });
    return handleJson<MessageDto[]>(res);
  },

  async deleteConversation(token: string, conversationId: string): Promise<void> {
    const res = await fetch(`${API_URL}/api/conversations/${conversationId}`, {
      method: "DELETE",
      headers: authHeaders(token),
    });
    if (!res.ok) throw new Error("Failed to delete conversation");
  },

  async streamChat(
    token: string,
    payload: { conversationId?: string; message: string; category: ChatCategory },
    callbacks: {
      onMeta: (meta: ChatResponse) => void;
      onToken: (token: string) => void;
      onDone: () => void;
    }
  ): Promise<void> {
    const res = await fetch(`${API_URL}/api/chat/stream`, {
      method: "POST",
      headers: authHeaders(token),
      body: JSON.stringify(payload),
    });
    if (!res.ok || !res.body) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.message || `Stream failed (${res.status})`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let currentEvent = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const line = rawLine.replace(/\r$/, "");
        if (line.startsWith("event:")) {
          currentEvent = line.slice(6).trim();
        } else if (line.startsWith("data:")) {
          const data = line.slice(5).trimStart();
          if (currentEvent === "meta") {
            callbacks.onMeta(JSON.parse(data));
          } else if (currentEvent === "token") {
            callbacks.onToken(data);
          } else if (currentEvent === "done") {
            callbacks.onDone();
          }
        }
      }
    }
  },

  async rateMessage(
    token: string,
    messageId: string,
    rating: "UP" | "DOWN",
    feedbackText?: string
  ): Promise<MessageDto> {
    const res = await fetch(`${API_URL}/api/messages/${messageId}/feedback`, {
      method: "POST",
      headers: authHeaders(token),
      body: JSON.stringify({ rating, feedbackText }),
    });
    return handleJson<MessageDto>(res);
  },

  async updatePreferences(
    token: string,
    prefs: { chatbotName?: string; theme?: ThemeMode; defaultCategory?: ChatCategory }
  ): Promise<UserDto> {
    const res = await fetch(`${API_URL}/api/users/preferences`, {
      method: "PATCH",
      headers: authHeaders(token),
      body: JSON.stringify(prefs),
    });
    return handleJson<UserDto>(res);
  },

  async getAnalytics(token: string): Promise<AnalyticsResponse> {
    const res = await fetch(`${API_URL}/api/admin/analytics`, {
      headers: authHeaders(token),
    });
    return handleJson<AnalyticsResponse>(res);
  },
};
