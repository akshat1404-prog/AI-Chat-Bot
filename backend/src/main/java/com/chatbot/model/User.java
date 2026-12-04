package com.chatbot.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "users")
public class User {

    @Id
    private String id;

    @Indexed(unique = true)
    private String email;

    private String name;
    private String passwordHash;
    private Role role = Role.USER;
    private UserPreferences preferences = new UserPreferences();
    private Instant createdAt = Instant.now();

    public enum Role {
        USER, ADMIN
    }

    public static class UserPreferences {
        private String chatbotName = "Nova AI";
        private String theme = "system"; // system | light | dark
        private ChatCategory defaultCategory = ChatCategory.CASUAL;

        public String getChatbotName() { return chatbotName; }
        public void setChatbotName(String chatbotName) { this.chatbotName = chatbotName; }

        public String getTheme() { return theme; }
        public void setTheme(String theme) { this.theme = theme; }

        public ChatCategory getDefaultCategory() { return defaultCategory; }
        public void setDefaultCategory(ChatCategory defaultCategory) { this.defaultCategory = defaultCategory; }
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }

    public UserPreferences getPreferences() { return preferences; }
    public void setPreferences(UserPreferences preferences) { this.preferences = preferences; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
