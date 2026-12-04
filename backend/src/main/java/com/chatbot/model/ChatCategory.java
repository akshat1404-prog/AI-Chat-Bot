package com.chatbot.model;

public enum ChatCategory {
    CASUAL("You are a friendly, helpful, and conversational AI assistant."),
    PROFESSIONAL("You are a concise, formal, and precise professional AI assistant."),
    CREATIVE("You are an imaginative, expressive, and creative AI assistant.");

    private final String systemPrompt;

    ChatCategory(String systemPrompt) {
        this.systemPrompt = systemPrompt;
    }

    public String getSystemPrompt() {
        return systemPrompt;
    }
}
