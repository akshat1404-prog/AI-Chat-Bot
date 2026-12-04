package com.chatbot.service;

import com.chatbot.model.ChatCategory;
import com.chatbot.model.Message;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class AiService {

    private static final Logger log = LoggerFactory.getLogger(AiService.class);

    private final RestClient restClient;
    private final String apiKey;
    private final String model;

    public AiService(
            @Value("${app.ai.openai.base-url}") String baseUrl,
            @Value("${app.ai.openai.api-key:}") String apiKey,
            @Value("${app.ai.openai.model:gpt-4o-mini}") String model
    ) {
        this.restClient = RestClient.builder().baseUrl(baseUrl).build();
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = model;
    }

    public String generateReply(String chatbotName, ChatCategory category, List<Message> history, String userPrompt) {
        if (apiKey.isEmpty()) {
            return generateDemoReply(chatbotName, category, userPrompt);
        }

        List<Map<String, String>> messages = new ArrayList<>();
        messages.add(Map.of(
                "role", "system",
                "content", "Your name is " + chatbotName + ". " + category.getSystemPrompt()
        ));

        // Include up to the last 10 messages for conversational context
        int start = Math.max(0, history.size() - 10);
        for (int i = start; i < history.size(); i++) {
            Message m = history.get(i);
            messages.add(Map.of(
                    "role", m.getSender() == Message.Sender.USER ? "user" : "assistant",
                    "content", m.getContent()
            ));
        }
        messages.add(Map.of("role", "user", "content", userPrompt));

        try {
            @SuppressWarnings("unchecked")
            Map<String, Object> response = restClient.post()
                    .uri("/chat/completions")
                    .header("Authorization", "Bearer " + apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "model", model,
                            "messages", messages,
                            "temperature", category == ChatCategory.CREATIVE ? 0.9 : 0.6
                    ))
                    .retrieve()
                    .body(Map.class);

            if (response != null && response.get("choices") instanceof List<?> choices && !choices.isEmpty()) {
                Object first = choices.get(0);
                if (first instanceof Map<?, ?> choiceMap && choiceMap.get("message") instanceof Map<?, ?> msgMap) {
                    Object content = msgMap.get("content");
                    if (content != null) {
                        return content.toString().trim();
                    }
                }
            }
            return "I received an empty response from the AI provider. Please try again.";
        } catch (Exception ex) {
            log.warn("OpenAI API call failed, returning graceful error message: {}", ex.getMessage());
            return "Sorry, I couldn't reach the AI service right now (" + ex.getMessage() + ").";
        }
    }

    @Cacheable(value = "demoReplies", key = "#category.name() + ':' + #userPrompt.toLowerCase().trim()")
    public String generateDemoReply(String chatbotName, ChatCategory category, String userPrompt) {
        String tone = switch (category) {
            case CASUAL -> "Hey there!";
            case PROFESSIONAL -> "Certainly.";
            case CREATIVE -> "Imagine this:";
        };
        return tone + " I'm **" + chatbotName + "** running in **Demo Mode** (no `OPENAI_API_KEY` configured yet).\n\n"
                + "You asked: *\"" + userPrompt + "\"*\n\n"
                + "Set `OPENAI_API_KEY` in your backend environment to switch to live LLM responses.";
    }
}
