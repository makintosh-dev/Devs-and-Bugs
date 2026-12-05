package com.devsandbugs.mapper;

import com.devsandbugs.dto.ApiDtos.*;
import com.devsandbugs.entity.*;
import com.devsandbugs.enums.BugStatus;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class DtoMapper {

    public UserSummaryDto toUserDto(User u) {
        return new UserSummaryDto(u.getId(), u.getName(), u.getEmail(), u.getRole(), u.isActive(), u.getCreatedAt());
    }

    public ProjectMemberDto toProjectMemberDto(ProjectMember pm) {
        return new ProjectMemberDto(
            pm.getId(),
            pm.getProject().getId(),
            pm.getUser().getId(),
            pm.getUser().getName(),
            pm.getUser().getEmail(),
            pm.getUser().getRole(),
            pm.getUser().isActive(),
            pm.getJoinedAt()
        );
    }

    public BugDto toBugDto(Bug b, List<BugStatus> allowedNextStatuses) {
        return new BugDto(
            b.getId(),
            String.format("BUG-%03d", b.getId()),
            b.getTitle(),
            b.getDescription(),
            b.getProject().getId(),
            b.getProject().getName(),
            b.getReportedBy().getId(),
            b.getReportedBy().getName(),
            b.getAssignedTo() != null ? b.getAssignedTo().getId() : null,
            b.getAssignedTo() != null ? b.getAssignedTo().getName() : null,
            b.getSeverity(),
            b.getPriority(),
            b.getStatus(),
            allowedNextStatuses,
            b.getCreatedAt(),
            b.getUpdatedAt()
        );
    }

    public CommentDto toCommentDto(Comment c) {
        return new CommentDto(
            c.getId(),
            c.getBug().getId(),
            c.getUser().getId(),
            c.getUser().getName(),
            c.getUser().getRole(),
            c.getContent(),
            c.getCreatedAt()
        );
    }

    public BugHistoryDto toHistoryDto(BugHistory h) {
        return new BugHistoryDto(
            h.getId(),
            h.getBug().getId(),
            h.getChangedBy().getId(),
            h.getChangedBy().getName(),
            h.getFieldName(),
            h.getOldValue(),
            h.getNewValue(),
            h.getChangedAt()
        );
    }
}
