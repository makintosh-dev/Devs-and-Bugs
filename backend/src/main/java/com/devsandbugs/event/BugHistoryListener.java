package com.devsandbugs.event;

import com.devsandbugs.entity.BugHistory;
import com.devsandbugs.repository.BugHistoryRepository;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
public class BugHistoryListener {

    private final BugHistoryRepository historyRepository;

    public BugHistoryListener(BugHistoryRepository historyRepository) {
        this.historyRepository = historyRepository;
    }

    @EventListener
    public void handleBugChange(BugChangeEvent event) {
        BugHistory entry = new BugHistory();
        entry.setBug(event.bug());
        entry.setChangedBy(event.changedBy());
        entry.setFieldName(event.fieldName());
        entry.setOldValue(event.oldValue());
        entry.setNewValue(event.newValue());
        historyRepository.save(entry);
    }
}
