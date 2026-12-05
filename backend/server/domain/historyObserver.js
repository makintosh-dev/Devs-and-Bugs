// Simple observer bus so bug edits automatically log into bug_history
export class BugEventBus {
  constructor() {
    this.listeners = [];
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((fn) => fn !== listener);
    };
  }

  publish(event) {
    for (const fn of this.listeners) {
      fn(event);
    }
  }
}
