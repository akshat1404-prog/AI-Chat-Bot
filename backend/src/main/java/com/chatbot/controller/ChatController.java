package com.chatbot.controller;

import com.chatbot.dto.Dto.*;
import com.chatbot.model.Conversation;
import com.chatbot.model.User;
import com.chatbot.service.ChatService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@RestController
@RequestMapping("/api")
public class ChatController {

    private final ChatService chatService;
    private final ExecutorService streamExecutor = Executors.newVirtualThreadPerTaskExecutor();

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @GetMapping("/conversations")
    public List<Conversation> listConversations(@AuthenticationPrincipal User user) {
        return chatService.getUserConversations(user.getId());
    }

    @GetMapping("/conversations/{id}/messages")
    public List<MessageDto> getMessages(@AuthenticationPrincipal User user, @PathVariable String id) {
        return chatService.getConversationMessages(user.getId(), id);
    }

    @DeleteMapping("/conversations/{id}")
    public void deleteConversation(@AuthenticationPrincipal User user, @PathVariable String id) {
        chatService.deleteConversation(user.getId(), id);
    }

    @PostMapping("/chat")
    public ChatResponse sendMessage(@AuthenticationPrincipal User user, @Valid @RequestBody ChatRequest request) {
        return chatService.sendMessage(user, request);
    }

    @PostMapping(value = "/chat/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter streamMessage(@AuthenticationPrincipal User user, @Valid @RequestBody ChatRequest request) {
        SseEmitter emitter = new SseEmitter(60_000L);
        streamExecutor.submit(() -> {
            try {
                ChatResponse response = chatService.sendMessage(user, request);
                emitter.send(SseEmitter.event().name("meta").data(response));
                String[] tokens = response.aiMessage().content().split("(?<=\\s)");
                for (String token : tokens) {
                    emitter.send(SseEmitter.event().name("token").data(token));
                    Thread.sleep(18);
                }
                emitter.send(SseEmitter.event().name("done").data("complete"));
                emitter.complete();
            } catch (IOException | InterruptedException ex) {
                emitter.completeWithError(ex);
            } catch (Exception ex) {
                try {
                    emitter.send(SseEmitter.event().name("error").data(ex.getMessage()));
                } catch (IOException ignored) {}
                emitter.completeWithError(ex);
            }
        });
        return emitter;
    }

    @PostMapping("/messages/{id}/feedback")
    public MessageDto rateMessage(
            @AuthenticationPrincipal User user,
            @PathVariable String id,
            @Valid @RequestBody FeedbackRequest request
    ) {
        return chatService.rateMessage(user.getId(), id, request);
    }
}
