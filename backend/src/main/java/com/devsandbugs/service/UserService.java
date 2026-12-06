package com.devsandbugs.service;

import com.devsandbugs.dto.UserDtos.CreateUserRequest;
import com.devsandbugs.dto.UserDtos.UpdateUserRequest;
import com.devsandbugs.dto.UserDtos.UserDto;
import com.devsandbugs.entity.User;
import com.devsandbugs.enums.Role;
import com.devsandbugs.exception.BadRequestException;
import com.devsandbugs.exception.ConflictException;
import com.devsandbugs.exception.ForbiddenActionException;
import com.devsandbugs.exception.ResourceNotFoundException;
import com.devsandbugs.mapper.EntityMapper;
import com.devsandbugs.repository.UserRepository;
import java.util.List;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EntityMapper mapper;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder, EntityMapper mapper) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<UserDto> listUsers(User actor) {
        if (actor.getRole() != Role.ADMIN) {
            throw new ForbiddenActionException("Only administrators can view the user list.");
        }
        return userRepository.findAll().stream().map(mapper::toUserDto).toList();
    }

    @Transactional(readOnly = true)
    public List<UserDto> listDirectory(User actor) {
        if (actor.getRole() != Role.ADMIN && actor.getRole() != Role.MANAGER) {
            throw new ForbiddenActionException("Only admins and managers can view the member directory.");
        }
        return userRepository.findByActiveTrue().stream().map(mapper::toUserDto).toList();
    }

    @Transactional(readOnly = true)
    public UserDto getUser(User actor, Long id) {
        if (actor.getRole() != Role.ADMIN && !actor.getId().equals(id)) {
            throw new ForbiddenActionException("You do not have permission to view this user.");
        }
        User user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User #" + id + " not found."));
        return mapper.toUserDto(user);
    }

    @Transactional
    public UserDto createUser(User actor, CreateUserRequest req) {
        if (actor.getRole() != Role.ADMIN) {
            throw new ForbiddenActionException("Only administrators can create users.");
        }
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("An account with email \"" + email + "\" already exists.");
        }

        User user = new User();
        user.setName(req.name().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(req.role());
        user.setActive(true);
        return mapper.toUserDto(userRepository.save(user));
    }

    @Transactional
    public UserDto updateUser(User actor, Long id, UpdateUserRequest req) {
        if (actor.getRole() != Role.ADMIN) {
            throw new ForbiddenActionException("Only administrators can update users.");
        }
        User user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User #" + id + " not found."));

        if (req.name() != null) {
            String trimmed = req.name().trim();
            if (trimmed.length() < 2) {
                throw new BadRequestException("Name must be at least 2 characters.");
            }
            user.setName(trimmed);
        }
        if (req.email() != null && !req.email().isBlank()) {
            String normalized = req.email().trim().toLowerCase();
            if (!normalized.equalsIgnoreCase(user.getEmail()) && userRepository.existsByEmailIgnoreCase(normalized)) {
                throw new ConflictException("Email \"" + normalized + "\" is already in use.");
            }
            user.setEmail(normalized);
        }
        if (req.role() != null) {
            user.setRole(req.role());
        }
        if (req.password() != null && !req.password().isBlank()) {
            user.setPasswordHash(passwordEncoder.encode(req.password()));
        }

        return mapper.toUserDto(userRepository.save(user));
    }

    @Transactional
    public UserDto updateStatus(User actor, Long id, boolean active) {
        if (actor.getRole() != Role.ADMIN) {
            throw new ForbiddenActionException("Only administrators can change account status.");
        }
        if (actor.getId().equals(id) && !active) {
            throw new BadRequestException("Administrators cannot deactivate themselves.");
        }
        User user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User #" + id + " not found."));
        user.setActive(active);
        return mapper.toUserDto(userRepository.save(user));
    }
}
