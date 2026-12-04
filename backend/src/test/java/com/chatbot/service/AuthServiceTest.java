package com.chatbot.service;

import com.chatbot.dto.Dto.LoginRequest;
import com.chatbot.dto.Dto.RegisterRequest;
import com.chatbot.model.User;
import com.chatbot.repository.UserRepository;
import com.chatbot.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    private PasswordEncoder passwordEncoder;
    private JwtService jwtService;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        jwtService = new JwtService("test-secret-key-with-at-least-32-characters-123456", 3600000);
        authService = new AuthService(userRepository, passwordEncoder, jwtService);
    }

    @Test
    void registerFirstUserGrantsAdminAndReturnsToken() {
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(false);
        when(userRepository.count()).thenReturn(0L);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId("user-1");
            return u;
        });

        var res = authService.register(new RegisterRequest("Alice", "alice@example.com", "secret123"));

        assertNotNull(res.token());
        assertTrue(jwtService.isValid(res.token()));
        assertEquals(User.Role.ADMIN, res.user().role());
        assertEquals("alice@example.com", res.user().email());
    }

    @Test
    void loginWithValidCredentialsSucceeds() {
        User user = new User();
        user.setId("user-2");
        user.setEmail("bob@example.com");
        user.setName("Bob");
        user.setPasswordHash(passwordEncoder.encode("mypassword"));

        when(userRepository.findByEmail("bob@example.com")).thenReturn(Optional.of(user));

        var res = authService.login(new LoginRequest("bob@example.com", "mypassword"));

        assertEquals("user-2", jwtService.extractUserId(res.token()));
        assertEquals("Bob", res.user().name());
    }
}
