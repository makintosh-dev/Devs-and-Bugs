package com.devsandbugs.controller;

import com.devsandbugs.dto.UserDtos.CreateUserRequest;
import com.devsandbugs.dto.UserDtos.UpdateUserRequest;
import com.devsandbugs.dto.UserDtos.UserDto;
import com.devsandbugs.dto.UserDtos.UserStatusRequest;
import com.devsandbugs.entity.User;
import com.devsandbugs.service.UserService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<List<UserDto>> listUsers(@AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(userService.listUsers(actor));
    }

    @GetMapping("/directory")
    public ResponseEntity<List<UserDto>> directory(@AuthenticationPrincipal User actor) {
        return ResponseEntity.ok(userService.listDirectory(actor));
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserDto> getUser(@AuthenticationPrincipal User actor, @PathVariable Long id) {
        return ResponseEntity.ok(userService.getUser(actor, id));
    }

    @PostMapping
    public ResponseEntity<UserDto> createUser(
        @AuthenticationPrincipal User actor,
        @Valid @RequestBody CreateUserRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.createUser(actor, request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<UserDto> updateUser(
        @AuthenticationPrincipal User actor,
        @PathVariable Long id,
        @Valid @RequestBody UpdateUserRequest request
    ) {
        return ResponseEntity.ok(userService.updateUser(actor, id, request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<UserDto> updateStatus(
        @AuthenticationPrincipal User actor,
        @PathVariable Long id,
        @Valid @RequestBody UserStatusRequest request
    ) {
        return ResponseEntity.ok(userService.updateStatus(actor, id, request.active()));
    }
}
