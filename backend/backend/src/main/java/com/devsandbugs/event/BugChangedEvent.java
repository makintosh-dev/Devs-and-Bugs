package com.devsandbugs.event;

import com.devsandbugs.entity.Bug;
import com.devsandbugs.entity.User;

public record BugChangedEvent(
    Bug bug,
    User changedBy,
    String fieldName,
    String oldValue,
    String newValue
) {}
