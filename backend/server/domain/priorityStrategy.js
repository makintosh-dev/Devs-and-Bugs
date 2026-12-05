import { BugPriority, BugSeverity } from './types.js';

// Strategy pattern: swap between severity-only and keyword-based priority suggestions

export class SeverityBasedPriorityStrategy {
  constructor() {
    this.strategyName = 'SEVERITY_BASELINE';
  }

  recommend(severity) {
    if (severity === BugSeverity.CRITICAL) {
      return {
        recommendedPriority: BugPriority.URGENT,
        strategyUsed: this.strategyName,
        rationale: 'Critical bugs default to urgent priority.',
      };
    }
    if (severity === BugSeverity.HIGH) {
      return {
        recommendedPriority: BugPriority.HIGH,
        strategyUsed: this.strategyName,
        rationale: 'High severity maps to high priority.',
      };
    }
    if (severity === BugSeverity.MEDIUM) {
      return {
        recommendedPriority: BugPriority.MEDIUM,
        strategyUsed: this.strategyName,
        rationale: 'Medium severity maps to medium priority.',
      };
    }
    return {
      recommendedPriority: BugPriority.LOW,
      strategyUsed: this.strategyName,
      rationale: 'Low severity maps to low priority.',
    };
  }
}

const URGENT_WORDS = [
  'crash',
  'outage',
  'security',
  'bypass',
  'data loss',
  'payment',
  '500',
  'deadlock',
  'production',
];

export class KeywordUrgencyPriorityStrategy {
  constructor() {
    this.strategyName = 'KEYWORD_URGENCY';
  }

  recommend(severity, title = '', description = '') {
    const text = `${title} ${description}`.toLowerCase();
    const hit = URGENT_WORDS.find((word) => text.includes(word));

    if (hit) {
      return {
        recommendedPriority: BugPriority.URGENT,
        strategyUsed: this.strategyName,
        rationale: `Found "${hit}" in the report, so bumped priority to URGENT.`,
      };
    }

    if (severity === BugSeverity.CRITICAL) {
      return {
        recommendedPriority: BugPriority.URGENT,
        strategyUsed: this.strategyName,
        rationale: 'Critical severity defaults to urgent.',
      };
    }
    if (severity === BugSeverity.HIGH) {
      return {
        recommendedPriority: BugPriority.HIGH,
        strategyUsed: this.strategyName,
        rationale: 'No urgent keywords found; keeping high priority.',
      };
    }
    if (severity === BugSeverity.MEDIUM) {
      return {
        recommendedPriority: BugPriority.MEDIUM,
        strategyUsed: this.strategyName,
        rationale: 'No urgent keywords found; keeping medium priority.',
      };
    }

    return {
      recommendedPriority: BugPriority.LOW,
      strategyUsed: this.strategyName,
      rationale: 'No urgent keywords found; keeping low priority.',
    };
  }
}

export class PriorityStrategyContext {
  constructor(strategy = new KeywordUrgencyPriorityStrategy()) {
    this.strategy = strategy;
  }

  setStrategy(strategy) {
    this.strategy = strategy;
  }

  execute(severity, title, description) {
    return this.strategy.recommend(severity, title, description);
  }
}

export function resolvePriorityStrategy(strategyKey) {
  if (strategyKey === 'SEVERITY_BASELINE') {
    return new SeverityBasedPriorityStrategy();
  }
  return new KeywordUrgencyPriorityStrategy();
}
