package com.devsandbugs.pattern.strategy;

import com.devsandbugs.dto.ApiDtos.PriorityRecommendationDto;
import com.devsandbugs.enums.BugSeverity;

/**
 * Strategy Pattern: Interchangeable priority recommendation algorithm.
 */
public interface PriorityRecommendationStrategy {
    String getStrategyName();
    PriorityRecommendationDto recommend(BugSeverity severity, String title, String description);
}
