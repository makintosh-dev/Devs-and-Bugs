package com.devsandbugs.service;

import com.devsandbugs.dto.ApiDtos.*;
import com.devsandbugs.entity.User;
import com.devsandbugs.enums.Role;
import com.devsandbugs.exception.*;
import com.devsandbugs.mapper.DtoMapper;
import com.devsandbugs.repository.UserRepository;
import java.util.List;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final DtoMapper mapper;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder, DtoMapper mapper) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<UserSummaryDto> listUsers(User actor) {
        if (actor.getRole() != Role.ADMIN) {
            throw new ForbiddenBusinessException("Only administrators can view the user list.");
        }
        return userRepository.findAll().stream().map(mapper::toUserDto).toList();
    }

    @Transactional(readOnly = true)
    public List<UserSummaryDto> listDirectory(User actor) {
        if (actor.getRole() != Role.ADMIN && actor.getRole() != Role.MANAGER) {
            throw new ForbiddenBusinessException("Only admins and managers can view the directory.");
        }
        return userRepository.findByActiveTrue().stream().map(mapper::toUserDto).toList();
    }

    @Transactional(readOnly = true)
    public UserSummaryDto getUser(User actor, Long id) {
        if (actor.getRole() != Role.ADMIN && !actor.getId().equals(id)) {
            throw new ForbiddenBusinessException("Forbidden user access.");
        }
        User u = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User #" + id + " not found"));
        return mapper.toUserDto(u);
    }

    @Transactional
    public UserSummaryDto createUser(User actor, CreateUserRequest req) {
        if (actor.getRole() != Role.ADMIN) {
            throw new ForbiddenBusinessException("Only administrators can create users.");
        }
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("Email already exists: " + email);
        }
        User u = new User();
        u.setName(req.name().trim());
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(req.password()));
        u.setRole(req.role());
        u.setActive(true);
        return mapper.toUserDto(userRepository.save(u));
    }

    @Transactional
    public UserSummaryDto updateUser(User actor, Long id, UpdateUserRequest req) {
        if (actor.getRole() != Role.ADMIN) {
            throw new ForbiddenBusinessException("Only administrators can update users.");
        }
        User u = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User #" + id + " not found"));

        if (req.name() != null && !req.name().isBlank()) {
            u.setName(req.name().trim());
        }
        if (req.email() != null && !req.email().isBlank()) {
            String normalized = req.email().trim().toLowerCase();
            if (!normalized.equalsIgnoreCase(u.getEmail()) && userRepository.existsByEmailIgnoreCase(normalized)) {
                throw new ConflictException("Email already in use: " + normalized);
            }
            u.setEmail(normalized);
        }
        if (req.role() != null) {
            u.setRole(req.role());
        }
        if (req.password() != null && !req.password().isBlank()) {
            u.setPasswordHash(passwordEncoder.encode(req.password()));
        }
        return mapper.toUserDto(userRepository.save(u));
    }

    @Transactional
    public UserSummaryDto updateStatus(User actor, Long id, boolean active) {
        if (actor.getRole() != Role.ADMIN) {
            throw new ForbiddenBusinessException("Only administrators can change account status.");
        }
        if (actor.getId().equals(id) && !active) {
            throw new BadRequestBusinessException("Administrators cannot deactivate themselves.");
        }
        User u = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User #" + id + " not found"));
        u.setActive(active);
        return mapper.toUserDto(userRepository.save(u));
    }
}
