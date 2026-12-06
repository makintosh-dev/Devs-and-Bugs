package com.devsandbugs.pattern.strategy;

import com.devsandbugs.dto.BugDtos.PriorityRecommendationDto;
import com.devsandbugs.enums.BugPriority;
import com.devsandbugs.enums.BugSeverity;
import org.springframework.stereotype.Component;

@Component("SEVERITY_BASELINE")
public class SeverityPriorityStrategy implements PriorityStrategy {

    @Override
    public String getName() {
        return "SEVERITY_BASELINE";
    }

    @Override
    public PriorityRecommendationDto recommend(BugSeverity severity, String title, String description) {
        return switch (severity) {
            case CRITICAL -> new PriorityRecommendationDto(BugPriority.URGENT, getName(), "Critical severity maps to urgent priority.");
            case HIGH -> new PriorityRecommendationDto(BugPriority.HIGH, getName(), "High severity maps to high priority.");
            case MEDIUM -> new PriorityRecommendationDto(BugPriority.MEDIUM, getName(), "Medium severity maps to medium priority.");
            case LOW -> new PriorityRecommendationDto(BugPriority.LOW, getName(), "Low severity maps to low priority.");
        };
    }
}
