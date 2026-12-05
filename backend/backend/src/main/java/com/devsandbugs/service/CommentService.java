package com.devsandbugs.service;

import com.devsandbugs.dto.ApiDtos.CommentDto;
import com.devsandbugs.entity.Bug;
import com.devsandbugs.entity.Comment;
import com.devsandbugs.entity.User;
import com.devsandbugs.enums.Role;
import com.devsandbugs.exception.ForbiddenBusinessException;
import com.devsandbugs.exception.ResourceNotFoundException;
import com.devsandbugs.mapper.DtoMapper;
import com.devsandbugs.repository.CommentRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final BugService bugService;
    private final DtoMapper mapper;

    public CommentService(CommentRepository commentRepository, BugService bugService, DtoMapper mapper) {
        this.commentRepository = commentRepository;
        this.bugService = bugService;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<CommentDto> listComments(User actor, Long bugId) {
        bugService.findAccessibleBug(actor, bugId);
        return commentRepository.findByBugIdOrderByCreatedAtAsc(bugId).stream()
            .map(mapper::toCommentDto)
            .toList();
    }

    @Transactional
    public CommentDto addComment(User actor, Long bugId, String content) {
        Bug bug = bugService.findAccessibleBug(actor, bugId);
        Comment c = new Comment();
        c.setBug(bug);
        c.setUser(actor);
        c.setContent(content.trim());
        return mapper.toCommentDto(commentRepository.save(c));
    }

    @Transactional
    public void deleteComment(User actor, Long commentId) {
        Comment c = commentRepository.findById(commentId)
            .orElseThrow(() -> new ResourceNotFoundException("Comment #" + commentId + " not found"));
        if (!c.getUser().getId().equals(actor.getId()) && actor.getRole() != Role.ADMIN) {
            throw new ForbiddenBusinessException("You can only delete your own comments.");
        }
        commentRepository.delete(c);
    }
}
