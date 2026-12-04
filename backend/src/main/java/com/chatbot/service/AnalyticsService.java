package com.chatbot.service;

import com.chatbot.dto.Dto.AnalyticsResponse;
import com.chatbot.model.Conversation;
import com.chatbot.model.Message;
import com.chatbot.repository.ConversationRepository;
import com.chatbot.repository.MessageRepository;
import com.chatbot.repository.UserRepository;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class AnalyticsService {

    private final UserRepository userRepository;
    private final ConversationRepository conversationRepository;
    private final MessageRepository messageRepository;
    private final MongoTemplate mongoTemplate;

    public AnalyticsService(
            UserRepository userRepository,
            ConversationRepository conversationRepository,
            MessageRepository messageRepository,
            MongoTemplate mongoTemplate
    ) {
        this.userRepository = userRepository;
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.mongoTemplate = mongoTemplate;
    }

    public AnalyticsResponse getAnalytics() {
        long totalUsers = userRepository.count();
        long totalConversations = conversationRepository.count();
        long totalMessages = messageRepository.count();
        long totalAiMessages = messageRepository.countBySender(Message.Sender.AI);
        long positiveRatings = messageRepository.countByRating(Message.Rating.UP);
        long negativeRatings = messageRepository.countByRating(Message.Rating.DOWN);

        double avgResponseTimeMs = computeAverageResponseTime();
        Map<String, Long> byCategory = computeConversationsByCategory();

        return new AnalyticsResponse(
                totalUsers,
                totalConversations,
                totalMessages,
                totalAiMessages,
                avgResponseTimeMs,
                positiveRatings,
                negativeRatings,
                byCategory
        );
    }

    private double computeAverageResponseTime() {
        Aggregation agg = Aggregation.newAggregation(
                Aggregation.match(Criteria.where("sender").is("AI").and("responseTimeMs").ne(null)),
                Aggregation.group().avg("responseTimeMs").as("avgTime")
        );
        AggregationResults<Map> results = mongoTemplate.aggregate(agg, Message.class, Map.class);
        Map<?, ?> unique = results.getUniqueMappedResult();
        if (unique != null && unique.get("avgTime") instanceof Number num) {
            return Math.round(num.doubleValue() * 100.0) / 100.0;
        }
        return 0.0;
    }

    private Map<String, Long> computeConversationsByCategory() {
        Aggregation agg = Aggregation.newAggregation(
                Aggregation.group("category").count().as("count")
        );
        AggregationResults<Map> results = mongoTemplate.aggregate(agg, Conversation.class, Map.class);
        Map<String, Long> map = new LinkedHashMap<>();
        for (Map<?, ?> row : results.getMappedResults()) {
            Object key = row.get("_id");
            Object count = row.get("count");
            if (key != null && count instanceof Number num) {
                map.put(key.toString(), num.longValue());
            }
        }
        return map;
    }
}
