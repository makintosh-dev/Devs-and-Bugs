package com.devsandbugs.pattern.strategy;

import com.devsandbugs.dto.BugDtos.PriorityRecommendationDto;
import com.devsandbugs.enums.BugSeverity;

public interface PriorityStrategy {
    String getName();
    PriorityRecommendationDto recommend(BugSeverity severity, String title, String description);
}
