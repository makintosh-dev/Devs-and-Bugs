package com.devsandbugs.pattern.strategy;

import com.devsandbugs.dto.BugDtos.PriorityRecommendationDto;
import com.devsandbugs.enums.BugPriority;
import com.devsandbugs.enums.BugSeverity;
import java.util.List;
import org.springframework.stereotype.Component;

@Component("KEYWORD_URGENCY")
public class KeywordPriorityStrategy implements PriorityStrategy {

    private static final List<String> URGENT_TERMS = List.of(
        "crash", "outage", "security", "bypass", "data loss", "payment", "500", "deadlock", "production"
    );

    @Override
    public String getName() {
        return "KEYWORD_URGENCY";
    }

    @Override
    public PriorityRecommendationDto recommend(BugSeverity severity, String title, String description) {
        String text = ((title == null ? "" : title) + " " + (description == null ? "" : description)).toLowerCase();
        for (String term : URGENT_TERMS) {
            if (text.contains(term)) {
                return new PriorityRecommendationDto(
                    BugPriority.URGENT,
                    getName(),
                    "Found \"" + term + "\" in the report, so priority is set to URGENT."
                );
            }
        }

        return switch (severity) {
            case CRITICAL -> new PriorityRecommendationDto(BugPriority.URGENT, getName(), "Critical severity defaults to urgent.");
            case HIGH -> new PriorityRecommendationDto(BugPriority.HIGH, getName(), "No urgent keywords found; keeping high priority.");
            case MEDIUM -> new PriorityRecommendationDto(BugPriority.MEDIUM, getName(), "No urgent keywords found; keeping medium priority.");
            case LOW -> new PriorityRecommendationDto(BugPriority.LOW, getName(), "No urgent keywords found; keeping low priority.");
        };
    }
}
