package com.chatbot.dto;

import com.chatbot.model.ChatCategory;
import com.chatbot.model.Message;
import com.chatbot.model.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.Map;

public class Dto {

    public record RegisterRequest(
            @NotBlank @Size(min = 2, max = 60) String name,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 100) String password
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record UserDto(
            String id,
            String name,
            String email,
            User.Role role,
            User.UserPreferences preferences
    ) {
        public static UserDto from(User user) {
            return new UserDto(user.getId(), user.getName(), user.getEmail(), user.getRole(), user.getPreferences());
        }
    }

    public record AuthResponse(String token, UserDto user) {}

    public record ChatRequest(
            String conversationId,
            @NotBlank @Size(max = 8000) String message,
            ChatCategory category
    ) {}

    public record MessageDto(
            String id,
            String conversationId,
            Message.Sender sender,
            String content,
            Message.Rating rating,
            String feedbackText,
            Long responseTimeMs,
            Instant createdAt
    ) {
        public static MessageDto from(Message m) {
            return new MessageDto(
                    m.getId(),
                    m.getConversationId(),
                    m.getSender(),
                    m.getContent(),
                    m.getRating(),
                    m.getFeedbackText(),
                    m.getResponseTimeMs(),
                    m.getCreatedAt()
            );
        }
    }

    public record ChatResponse(
            String conversationId,
            String conversationTitle,
            MessageDto userMessage,
            MessageDto aiMessage
    ) {}

    public record FeedbackRequest(
            Message.Rating rating,
            @Size(max = 500) String feedbackText
    ) {}

    public record PreferencesRequest(
            @Size(min = 1, max = 40) String chatbotName,
            String theme,
            ChatCategory defaultCategory
    ) {}

    public record AnalyticsResponse(
            long totalUsers,
            long totalConversations,
            long totalMessages,
            long totalAiMessages,
            double avgResponseTimeMs,
            long positiveRatings,
            long negativeRatings,
            Map<String, Long> conversationsByCategory
    ) {}

    public record ApiError(int status, String error, String message, Instant timestamp) {}
}
