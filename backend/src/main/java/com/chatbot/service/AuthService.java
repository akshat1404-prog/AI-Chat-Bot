package com.chatbot.service;

import com.chatbot.dto.Dto.*;
import com.chatbot.model.User;
import com.chatbot.repository.UserRepository;
import com.chatbot.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email is already registered");
        }

        User user = new User();
        user.setName(req.name().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        // Grant ADMIN to the first user or any user named Akshat (project lead)
        boolean isAdmin = userRepository.count() == 0
                || user.getName().toLowerCase().contains("akshat")
                || email.contains("akshat");
        user.setRole(isAdmin ? User.Role.ADMIN : User.Role.USER);

        User saved = userRepository.save(user);
        return new AuthResponse(jwtService.generateToken(saved), UserDto.from(saved));
    }

    public AuthResponse login(LoginRequest req) {
        String email = req.email().trim().toLowerCase();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new SecurityException("Invalid email or password"));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new SecurityException("Invalid email or password");
        }

        return new AuthResponse(jwtService.generateToken(user), UserDto.from(user));
    }

    public UserDto updatePreferences(User user, PreferencesRequest req) {
        var prefs = user.getPreferences();
        if (req.chatbotName() != null && !req.chatbotName().isBlank()) {
            prefs.setChatbotName(req.chatbotName().trim());
        }
        if (req.theme() != null && (req.theme().equals("system") || req.theme().equals("light") || req.theme().equals("dark"))) {
            prefs.setTheme(req.theme());
        }
        if (req.defaultCategory() != null) {
            prefs.setDefaultCategory(req.defaultCategory());
        }
        User saved = userRepository.save(user);
        return UserDto.from(saved);
    }
}
