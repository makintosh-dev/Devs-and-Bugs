package com.devsandbugs.pattern.strategy;

import com.devsandbugs.dto.ApiDtos.PriorityRecommendationDto;
import com.devsandbugs.enums.BugPriority;
import com.devsandbugs.enums.BugSeverity;
import java.util.List;
import org.springframework.stereotype.Component;

@Component("KEYWORD_URGENCY")
public class KeywordUrgencyPriorityStrategy implements PriorityRecommendationStrategy {

    private static final List<String> URGENT_KEYWORDS = List.of(
        "crash", "outage", "security", "bypass", "data loss", "payment", "500", "deadlock", "production"
    );

    @Override
    public String getStrategyName() {
        return "KEYWORD_URGENCY";
    }

    @Override
    public PriorityRecommendationDto recommend(BugSeverity severity, String title, String description) {
        String combined = ((title == null ? "" : title) + " " + (description == null ? "" : description)).toLowerCase();
        for (String kw : URGENT_KEYWORDS) {
            if (combined.contains(kw)) {
                return new PriorityRecommendationDto(
                    BugPriority.URGENT,
                    getStrategyName(),
                    "Detected high-risk keyword \"" + kw + "\"; escalated to URGENT."
                );
            }
        }
        if (severity == BugSeverity.CRITICAL) {
            return new PriorityRecommendationDto(BugPriority.URGENT, getStrategyName(), "Critical severity escalated to URGENT.");
        }
        if (severity == BugSeverity.HIGH) {
            return new PriorityRecommendationDto(BugPriority.HIGH, getStrategyName(), "High severity mapped to HIGH.");
        }
        if (severity == BugSeverity.MEDIUM) {
            return new PriorityRecommendationDto(BugPriority.MEDIUM, getStrategyName(), "Medium severity mapped to MEDIUM.");
        }
        return new PriorityRecommendationDto(BugPriority.LOW, getStrategyName(), "Low severity mapped to LOW.");
    }
}
