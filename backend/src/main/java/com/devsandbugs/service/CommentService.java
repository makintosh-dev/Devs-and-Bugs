package com.devsandbugs.service;

import com.devsandbugs.dto.BugDtos.CommentDto;
import com.devsandbugs.entity.Bug;
import com.devsandbugs.entity.Comment;
import com.devsandbugs.entity.User;
import com.devsandbugs.enums.Role;
import com.devsandbugs.exception.ForbiddenActionException;
import com.devsandbugs.exception.ResourceNotFoundException;
import com.devsandbugs.mapper.EntityMapper;
import com.devsandbugs.repository.CommentRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final BugService bugService;
    private final EntityMapper mapper;

    public CommentService(CommentRepository commentRepository, BugService bugService, EntityMapper mapper) {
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
        Comment comment = new Comment();
        comment.setBug(bug);
        comment.setUser(actor);
        comment.setContent(content.trim());
        return mapper.toCommentDto(commentRepository.save(comment));
    }

    @Transactional
    public void deleteComment(User actor, Long commentId) {
        Comment comment = commentRepository.findById(commentId)
            .orElseThrow(() -> new ResourceNotFoundException("Comment #" + commentId + " not found."));
        if (!comment.getUser().getId().equals(actor.getId()) && actor.getRole() != Role.ADMIN) {
            throw new ForbiddenActionException("You can only delete your own comments.");
        }
        commentRepository.delete(comment);
    }
}
