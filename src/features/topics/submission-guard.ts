export class SubmissionGuard {
  private readonly recent = new Map<string, number>();

  constructor(private readonly delayMilliseconds = 10_000) {}

  isRepeat(key: string, now = Date.now()) {
    for (const [storedKey, timestamp] of this.recent) {
      if (now - timestamp >= this.delayMilliseconds) this.recent.delete(storedKey);
    }

    const previous = this.recent.get(key);
    if (previous && now - previous < this.delayMilliseconds) return true;
    this.recent.set(key, now);
    return false;
  }

  clear(key: string) {
    this.recent.delete(key);
  }
}
