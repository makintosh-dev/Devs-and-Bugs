package com.devsandbugs.service;

import com.devsandbugs.dto.AuthDtos.LoginRequest;
import com.devsandbugs.dto.AuthDtos.LoginResponse;
import com.devsandbugs.dto.AuthDtos.ProfileUpdateRequest;
import com.devsandbugs.dto.UserDtos.UserDto;
import com.devsandbugs.entity.User;
import com.devsandbugs.exception.BadRequestException;
import com.devsandbugs.exception.ForbiddenActionException;
import com.devsandbugs.mapper.EntityMapper;
import com.devsandbugs.repository.UserRepository;
import com.devsandbugs.security.JwtService;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final EntityMapper mapper;

    public AuthService(
        UserRepository userRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        EntityMapper mapper
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
            .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new BadCredentialsException("Invalid credentials");
        }
        if (!user.isActive()) {
            throw new ForbiddenActionException("Account is deactivated. Contact an administrator.");
        }

        String token = jwtService.generateToken(user);
        return new LoginResponse(token, mapper.toUserDto(user));
    }

    @Transactional
    public UserDto updateOwnProfile(User actor, ProfileUpdateRequest req) {
        User user = userRepository.findById(actor.getId())
            .orElseThrow(() -> new BadCredentialsException("User not found"));

        if (req.name() != null) {
            String trimmed = req.name().trim();
            if (trimmed.length() < 2) {
                throw new BadRequestException("Name must be at least 2 characters.");
            }
            user.setName(trimmed);
        }

        if (req.newPassword() != null && !req.newPassword().isBlank()) {
            if (req.currentPassword() == null
                || !passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
                throw new BadRequestException("Current password is incorrect.");
            }
            user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        }

        return mapper.toUserDto(userRepository.save(user));
    }
}
