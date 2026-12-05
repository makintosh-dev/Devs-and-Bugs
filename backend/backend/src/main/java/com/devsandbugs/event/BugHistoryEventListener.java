package com.devsandbugs.event;

import com.devsandbugs.entity.BugHistory;
import com.devsandbugs.repository.BugHistoryRepository;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Observer Pattern: Listens for Spring BugChangedEvent domain events
 * and persists immutable BugHistory audit records.
 */
@Component
public class BugHistoryEventListener {

    private final BugHistoryRepository bugHistoryRepository;

    public BugHistoryEventListener(BugHistoryRepository bugHistoryRepository) {
        this.bugHistoryRepository = bugHistoryRepository;
    }

    @EventListener
    public void onBugChanged(BugChangedEvent event) {
        BugHistory history = new BugHistory();
        history.setBug(event.bug());
        history.setChangedBy(event.changedBy());
        history.setFieldName(event.fieldName());
        history.setOldValue(event.oldValue());
        history.setNewValue(event.newValue());
        bugHistoryRepository.save(history);
    }
}
