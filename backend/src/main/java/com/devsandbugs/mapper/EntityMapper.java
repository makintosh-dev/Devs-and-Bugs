package com.devsandbugs.mapper;

import com.devsandbugs.dto.BugDtos.BugDto;
import com.devsandbugs.dto.BugDtos.BugHistoryDto;
import com.devsandbugs.dto.BugDtos.CommentDto;
import com.devsandbugs.dto.ProjectDtos.ProjectMemberDto;
import com.devsandbugs.dto.UserDtos.UserDto;
import com.devsandbugs.entity.Bug;
import com.devsandbugs.entity.BugHistory;
import com.devsandbugs.entity.Comment;
import com.devsandbugs.entity.ProjectMember;
import com.devsandbugs.entity.User;
import com.devsandbugs.enums.BugStatus;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class EntityMapper {

    public static String formatBugKey(Long id) {
        return String.format("BUG-%03d", id);
    }

    public UserDto toUserDto(User user) {
        return new UserDto(
            user.getId(),
            user.getName(),
            user.getEmail(),
            user.getRole(),
            user.isActive(),
            user.getCreatedAt()
        );
    }

    public ProjectMemberDto toProjectMemberDto(ProjectMember member) {
        User u = member.getUser();
        return new ProjectMemberDto(
            member.getId(),
            member.getProject().getId(),
            u.getId(),
            u.getName(),
            u.getEmail(),
            u.getRole(),
            u.isActive(),
            member.getJoinedAt()
        );
    }

    public BugDto toBugDto(Bug bug, List<BugStatus> allowedNextStatuses) {
        User assignee = bug.getAssignedTo();
        return new BugDto(
            bug.getId(),
            formatBugKey(bug.getId()),
            bug.getTitle(),
            bug.getDescription(),
            bug.getProject().getId(),
            bug.getProject().getName(),
            bug.getReportedBy().getId(),
            bug.getReportedBy().getName(),
            assignee != null ? assignee.getId() : null,
            assignee != null ? assignee.getName() : null,
            bug.getSeverity(),
            bug.getPriority(),
            bug.getStatus(),
            allowedNextStatuses,
            bug.getCreatedAt(),
            bug.getUpdatedAt()
        );
    }

    public CommentDto toCommentDto(Comment comment) {
        return new CommentDto(
            comment.getId(),
            comment.getBug().getId(),
            comment.getUser().getId(),
            comment.getUser().getName(),
            comment.getUser().getRole(),
            comment.getContent(),
            comment.getCreatedAt()
        );
    }

    public BugHistoryDto toHistoryDto(BugHistory history) {
        return new BugHistoryDto(
            history.getId(),
            history.getBug().getId(),
            history.getChangedBy().getId(),
            history.getChangedBy().getName(),
            history.getFieldName(),
            history.getOldValue(),
            history.getNewValue(),
            history.getChangedAt()
        );
    }
}
