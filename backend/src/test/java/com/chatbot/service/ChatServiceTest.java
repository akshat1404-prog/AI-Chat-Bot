package com.chatbot.service;

import com.chatbot.dto.Dto.ChatRequest;
import com.chatbot.model.ChatCategory;
import com.chatbot.model.Conversation;
import com.chatbot.model.Message;
import com.chatbot.model.User;
import com.chatbot.repository.ConversationRepository;
import com.chatbot.repository.MessageRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ChatServiceTest {

    @Mock
    private ConversationRepository conversationRepository;

    @Mock
    private MessageRepository messageRepository;

    private AiService aiService;
    private ChatService chatService;

    @BeforeEach
    void setUp() {
        aiService = new AiService("https://api.openai.com/v1", "", "gpt-4o-mini");
        chatService = new ChatService(conversationRepository, messageRepository, aiService);
    }

    @Test
    void sendMessageCreatesConversationAndDemoReply() {
        User user = new User();
        user.setId("user-1");

        when(conversationRepository.save(any(Conversation.class))).thenAnswer(inv -> {
            Conversation c = inv.getArgument(0);
            if (c.getId() == null) c.setId("conv-1");
            return c;
        });
        when(messageRepository.findByConversationIdOrderByCreatedAtAsc("conv-1")).thenReturn(List.of());
        when(messageRepository.save(any(Message.class))).thenAnswer(inv -> {
            Message m = inv.getArgument(0);
            if (m.getId() == null) m.setId(m.getSender() == Message.Sender.USER ? "m-1" : "m-2");
            return m;
        });

        var res = chatService.sendMessage(user, new ChatRequest(null, "Hello Spring Boot!", ChatCategory.PROFESSIONAL));

        assertEquals("conv-1", res.conversationId());
        assertEquals("Hello Spring Boot!", res.userMessage().content());
        assertTrue(res.aiMessage().content().contains("Demo Mode"));
    }
}
