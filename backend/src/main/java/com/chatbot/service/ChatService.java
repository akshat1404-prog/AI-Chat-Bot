package com.chatbot.service;

import com.chatbot.dto.Dto.*;
import com.chatbot.model.ChatCategory;
import com.chatbot.model.Conversation;
import com.chatbot.model.Message;
import com.chatbot.model.User;
import com.chatbot.repository.ConversationRepository;
import com.chatbot.repository.MessageRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
public class ChatService {

    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final AiService aiService;

    public ChatService(
            ConversationRepository conversationRepository,
            MessageRepository messageRepository,
            AiService aiService
    ) {
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.aiService = aiService;
    }

    public List<Conversation> getUserConversations(String userId) {
        return conversationRepository.findByUserIdOrderByUpdatedAtDesc(userId);
    }

    public List<MessageDto> getConversationMessages(String userId, String conversationId) {
        conversationRepository.findByIdAndUserId(conversationId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Conversation not found"));
        return messageRepository.findByConversationIdOrderByCreatedAtAsc(conversationId)
                .stream()
                .map(MessageDto::from)
                .toList();
    }

    public void deleteConversation(String userId, String conversationId) {
        Conversation conv = conversationRepository.findByIdAndUserId(conversationId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Conversation not found"));
        messageRepository.deleteByConversationId(conv.getId());
        conversationRepository.delete(conv);
    }

    public ChatResponse sendMessage(User user, ChatRequest req) {
        ChatCategory category = req.category() != null
                ? req.category()
                : user.getPreferences().getDefaultCategory();

        Conversation conversation;
        if (req.conversationId() != null && !req.conversationId().isBlank()) {
            conversation = conversationRepository.findByIdAndUserId(req.conversationId(), user.getId())
                    .orElseThrow(() -> new IllegalArgumentException("Conversation not found"));
        } else {
            conversation = new Conversation();
            conversation.setUserId(user.getId());
            conversation.setCategory(category);
            String trimmed = req.message().trim();
            conversation.setTitle(trimmed.length() > 42 ? trimmed.substring(0, 42) + "..." : trimmed);
            conversation = conversationRepository.save(conversation);
        }

        List<Message> history = messageRepository.findByConversationIdOrderByCreatedAtAsc(conversation.getId());

        Message userMsg = new Message();
        userMsg.setConversationId(conversation.getId());
        userMsg.setUserId(user.getId());
        userMsg.setSender(Message.Sender.USER);
        userMsg.setContent(req.message().trim());
        userMsg = messageRepository.save(userMsg);

        long startMs = System.currentTimeMillis();
        String aiText = aiService.generateReply(
                user.getPreferences().getChatbotName(),
                conversation.getCategory(),
                history,
                req.message().trim()
        );
        long elapsedMs = System.currentTimeMillis() - startMs;

        Message aiMsg = new Message();
        aiMsg.setConversationId(conversation.getId());
        aiMsg.setUserId(user.getId());
        aiMsg.setSender(Message.Sender.AI);
        aiMsg.setContent(aiText);
        aiMsg.setResponseTimeMs(elapsedMs);
        aiMsg = messageRepository.save(aiMsg);

        conversation.setUpdatedAt(Instant.now());
        conversationRepository.save(conversation);

        return new ChatResponse(
                conversation.getId(),
                conversation.getTitle(),
                MessageDto.from(userMsg),
                MessageDto.from(aiMsg)
        );
    }

    public MessageDto rateMessage(String userId, String messageId, FeedbackRequest req) {
        Message message = messageRepository.findByIdAndUserId(messageId, userId)
                .orElseThrow(() -> new IllegalArgumentException("Message not found"));
        message.setRating(req.rating());
        message.setFeedbackText(req.feedbackText());
        return MessageDto.from(messageRepository.save(message));
    }
}
