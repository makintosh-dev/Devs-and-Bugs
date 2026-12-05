package com.devsandbugs.controller;

import com.devsandbugs.dto.ApiDtos.CommentDto;
import com.devsandbugs.dto.ApiDtos.CommentRequest;
import com.devsandbugs.entity.User;
import com.devsandbugs.service.CommentService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class CommentController {

    private final CommentService commentService;

    public CommentController(CommentService commentService) {
        this.commentService = commentService;
    }

    @GetMapping("/bugs/{id}/comments")
    public ResponseEntity<List<CommentDto>> listComments(
        @AuthenticationPrincipal User actor,
        @PathVariable Long id
    ) {
        return ResponseEntity.ok(commentService.listComments(actor, id));
    }

    @PostMapping("/bugs/{id}/comments")
    public ResponseEntity<CommentDto> addComment(
        @AuthenticationPrincipal User actor,
        @PathVariable Long id,
        @Valid @RequestBody CommentRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(commentService.addComment(actor, id, request.content()));
    }

    @DeleteMapping("/comments/{id}")
    public ResponseEntity<Void> deleteComment(
        @AuthenticationPrincipal User actor,
        @PathVariable Long id
    ) {
        commentService.deleteComment(actor, id);
        return ResponseEntity.noContent().build();
    }
}
