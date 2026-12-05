package com.devsandbugs.pattern.strategy;

import com.devsandbugs.dto.ApiDtos.PriorityRecommendationDto;
import com.devsandbugs.enums.BugPriority;
import com.devsandbugs.enums.BugSeverity;
import org.springframework.stereotype.Component;

@Component("SEVERITY_BASELINE")
public class SeverityBasedPriorityStrategy implements PriorityRecommendationStrategy {

    @Override
    public String getStrategyName() {
        return "SEVERITY_BASELINE";
    }

    @Override
    public PriorityRecommendationDto recommend(BugSeverity severity, String title, String description) {
        return switch (severity) {
            case CRITICAL -> new PriorityRecommendationDto(BugPriority.URGENT, getStrategyName(), "Critical severity maps to URGENT.");
            case HIGH -> new PriorityRecommendationDto(BugPriority.HIGH, getStrategyName(), "High severity maps to HIGH.");
            case MEDIUM -> new PriorityRecommendationDto(BugPriority.MEDIUM, getStrategyName(), "Medium severity maps to MEDIUM.");
            case LOW -> new PriorityRecommendationDto(BugPriority.LOW, getStrategyName(), "Low severity maps to LOW.");
        };
    }
}
