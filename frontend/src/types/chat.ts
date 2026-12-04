export type ChatCategory = "CASUAL" | "PROFESSIONAL" | "CREATIVE";
export type ThemeMode = "system" | "light" | "dark";

export interface UserPreferences {
  chatbotName: string;
  theme: ThemeMode;
  defaultCategory: ChatCategory;
}

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  preferences: UserPreferences;
}

export interface AuthResponse {
  token: string;
  user: UserDto;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  category: ChatCategory;
  createdAt: string;
  updatedAt: string;
}

export interface MessageDto {
  id: string;
  conversationId: string;
  sender: "USER" | "AI";
  content: string;
  rating: "UP" | "DOWN" | null;
  feedbackText: string | null;
  responseTimeMs: number | null;
  createdAt: string;
}

export interface ChatResponse {
  conversationId: string;
  conversationTitle: string;
  userMessage: MessageDto;
  aiMessage: MessageDto;
}

export interface AnalyticsResponse {
  totalUsers: number;
  totalConversations: number;
  totalMessages: number;
  totalAiMessages: number;
  avgResponseTimeMs: number;
  positiveRatings: number;
  negativeRatings: number;
  conversationsByCategory: Record<string, number>;
}
