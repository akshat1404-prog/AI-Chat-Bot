package com.chatbot.controller;

import com.chatbot.dto.Dto.*;
import com.chatbot.model.User;
import com.chatbot.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final AuthService authService;

    public UserController(AuthService authService) {
        this.authService = authService;
    }

    @PatchMapping("/preferences")
    public UserDto updatePreferences(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody PreferencesRequest request
    ) {
        return authService.updatePreferences(user, request);
    }
}
