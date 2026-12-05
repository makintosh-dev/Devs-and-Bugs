package com.devsandbugs.service;

import com.devsandbugs.dto.ApiDtos.*;
import com.devsandbugs.entity.User;
import com.devsandbugs.exception.BadRequestBusinessException;
import com.devsandbugs.exception.ForbiddenBusinessException;
import com.devsandbugs.mapper.DtoMapper;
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
    private final DtoMapper mapper;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       JwtService jwtService, DtoMapper mapper) {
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
            throw new ForbiddenBusinessException("Account is deactivated. Contact an administrator.");
        }

        String token = jwtService.generateToken(user);
        return new LoginResponse(token, mapper.toUserDto(user));
    }

    @Transactional
    public UserSummaryDto updateOwnProfile(User actor, ProfileUpdateRequest req) {
        if (req.name() != null && !req.name().isBlank()) {
            actor.setName(req.name().trim());
        }
        if (req.newPassword() != null && !req.newPassword().isBlank()) {
            if (req.currentPassword() == null || !passwordEncoder.matches(req.currentPassword(), actor.getPasswordHash())) {
                throw new BadRequestBusinessException("Current password is incorrect.");
            }
            actor.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        }
        return mapper.toUserDto(userRepository.save(actor));
    }
}
