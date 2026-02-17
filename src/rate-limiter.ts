/**
 * Token bucket rate limiter for Figma API
 * Respects Figma's rate limit tiers and handles backoff
 */
export class RateLimiter {
  private tokens: number;
  private readonly maxTokens: number;
  private readonly refillRate: number; // tokens per minute
  private lastRefill: number;
  private retryAfter: number | null = null;

  constructor(maxTokens: number = 10, refillRate: number = 10) {
    this.maxTokens = maxTokens;
    this.refillRate = refillRate;
    this.tokens = maxTokens;
    this.lastRefill = Date.now();
  }

  /**
   * Refill tokens based on time elapsed
   */
  private refill(): void {
    const now = Date.now();
    const timePassed = (now - this.lastRefill) / 1000 / 60; // minutes
    const tokensToAdd = timePassed * this.refillRate;
    
    this.tokens = Math.min(this.maxTokens, this.tokens + tokensToAdd);
    this.lastRefill = now;
  }

  /**
   * Check if we should retry based on Retry-After header
   */
  private shouldWaitForRetry(): boolean {
    if (this.retryAfter === null) return false;
    return Date.now() < this.retryAfter;
  }

  /**
   * Wait until we can make a request
   */
  async waitForToken(): Promise<void> {
    // Check retry-after first
    if (this.shouldWaitForRetry()) {
      const waitTime = this.retryAfter! - Date.now();
      await new Promise(resolve => setTimeout(resolve, waitTime));
      this.retryAfter = null;
    }

    // Refill tokens
    this.refill();

    // If no tokens available, wait until we get one
    while (this.tokens < 1) {
      const timeToNextToken = (1 - this.tokens) / this.refillRate * 60 * 1000;
      await new Promise(resolve => setTimeout(resolve, Math.max(timeToNextToken, 100)));
      this.refill();
    }

    // Consume a token
    this.tokens -= 1;
  }

  /**
   * Update rate limiter based on response headers
   */
  updateFromHeaders(headers: Headers): void {
    const retryAfter = headers.get('retry-after');
    if (retryAfter) {
      // Retry-After can be seconds or a date
      const seconds = parseInt(retryAfter);
      if (!isNaN(seconds)) {
        this.retryAfter = Date.now() + seconds * 1000;
      }
    }

    // Log rate limit info if available
    const remaining = headers.get('x-ratelimit-remaining');
    const limit = headers.get('x-ratelimit-limit');
    if (remaining && limit) {
      // Adjust our token count based on actual remaining
      this.tokens = Math.min(this.tokens, parseInt(remaining));
    }
  }

  /**
   * Set retry-after time manually (for 429 responses)
   */
  setRetryAfter(seconds: number): void {
    this.retryAfter = Date.now() + seconds * 1000;
  }
}
