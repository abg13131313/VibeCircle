/**
 * Retry Utility with Exponential Backoff
 * Handles transient failures in AI API calls
 */

export interface RetryOptions {
  maxRetries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  backoffMultiplier?: number;
  retryableErrors?: string[]; // Error messages/codes that should trigger retry
  onRetry?: (attempt: number, error: Error) => void;
}

const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxRetries: 5,
  initialDelayMs: 1000, // 1 second
  maxDelayMs: 30000, // 30 seconds
  backoffMultiplier: 2, // Exponential: 1s, 2s, 4s, 8s, 16s, 30s (capped)
  retryableErrors: ['429', '500', '502', '503', '504', 'timeout', 'network', 'ECONNRESET', 'ETIMEDOUT'],
  onRetry: () => {}
};

/**
 * Sleep for specified milliseconds
 */
export const sleep = (ms: number): Promise<void> =>
  new Promise(resolve => setTimeout(resolve, ms));

/**
 * Check if error is retryable
 */
function isRetryableError(error: any, retryableErrors: string[]): boolean {
  const errorString = String(error?.message || error || '').toLowerCase();
  const errorCode = String(error?.code || error?.status || '');

  return retryableErrors.some(pattern =>
    errorString.includes(pattern.toLowerCase()) ||
    errorCode.includes(pattern)
  );
}

/**
 * Calculate delay with exponential backoff
 */
function calculateDelay(
  attempt: number,
  initialDelayMs: number,
  maxDelayMs: number,
  backoffMultiplier: number
): number {
  const delay = initialDelayMs * Math.pow(backoffMultiplier, attempt);
  return Math.min(delay, maxDelayMs);
}

/**
 * Retry a function with exponential backoff
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < opts.maxRetries; attempt++) {
    try {
      // Attempt execution
      const result = await fn();
      return result;

    } catch (error: any) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Check if this is the last attempt
      const isLastAttempt = attempt === opts.maxRetries - 1;

      // Check if error is retryable
      const shouldRetry = isRetryableError(error, opts.retryableErrors);

      if (!shouldRetry || isLastAttempt) {
        // Don't retry non-retryable errors or last attempt
        throw lastError;
      }

      // Calculate delay
      const delay = calculateDelay(
        attempt,
        opts.initialDelayMs,
        opts.maxDelayMs,
        opts.backoffMultiplier
      );

      console.log(
        `⏳ Retry attempt ${attempt + 1}/${opts.maxRetries} after ${delay}ms (Error: ${lastError.message})`
      );

      // Call retry callback
      opts.onRetry(attempt + 1, lastError);

      // Wait before retrying
      await sleep(delay);
    }
  }

  // This should never happen due to the throw in the loop, but TypeScript needs it
  throw lastError || new Error('Max retries exceeded');
}

/**
 * Retry with fallback to alternative function
 */
export async function withRetryAndFallback<T>(
  primaryFn: () => Promise<T>,
  fallbackFn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  try {
    return await withRetry(primaryFn, options);
  } catch (primaryError) {
    console.warn('⚠️ Primary function failed, trying fallback...', primaryError);

    try {
      return await withRetry(fallbackFn, {
        ...options,
        maxRetries: Math.min(options.maxRetries || 3, 3) // Fewer retries for fallback
      });
    } catch (fallbackError) {
      console.error('❌ Both primary and fallback failed');
      throw new Error(
        `Primary: ${primaryError instanceof Error ? primaryError.message : 'Unknown'}, ` +
        `Fallback: ${fallbackError instanceof Error ? fallbackError.message : 'Unknown'}`
      );
    }
  }
}

/**
 * Retry batch operations with partial success handling
 */
export async function retryBatch<T, R>(
  items: T[],
  fn: (item: T) => Promise<R>,
  options: RetryOptions & {
    concurrency?: number;
    continueOnError?: boolean;
  } = {}
): Promise<{
  successes: R[];
  failures: Array<{ item: T; error: Error }>;
}> {
  const concurrency = options.concurrency || 3;
  const continueOnError = options.continueOnError ?? true;

  const successes: R[] = [];
  const failures: Array<{ item: T; error: Error }> = [];

  // Process in chunks for concurrency control
  for (let i = 0; i < items.length; i += concurrency) {
    const chunk = items.slice(i, i + concurrency);

    const results = await Promise.allSettled(
      chunk.map(item =>
        withRetry(() => fn(item), options)
      )
    );

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        successes.push(result.value);
      } else {
        failures.push({
          item: chunk[index],
          error: result.reason instanceof Error ? result.reason : new Error(String(result.reason))
        });

        if (!continueOnError) {
          throw failures[failures.length - 1].error;
        }
      }
    });
  }

  return { successes, failures };
}

/**
 * Circuit breaker to stop retrying after too many failures
 */
export class CircuitBreaker {
  private failureCount = 0;
  private lastFailureTime: number | null = null;
  private state: 'closed' | 'open' | 'half-open' = 'closed';

  constructor(
    private failureThreshold: number = 5,
    private resetTimeoutMs: number = 60000 // 1 minute
  ) {}

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    // Check if circuit is open
    if (this.state === 'open') {
      const timeSinceLastFailure = Date.now() - (this.lastFailureTime || 0);

      if (timeSinceLastFailure < this.resetTimeoutMs) {
        throw new Error('Circuit breaker is OPEN - too many recent failures');
      }

      // Try half-open state
      this.state = 'half-open';
      console.log('🔄 Circuit breaker entering HALF-OPEN state');
    }

    try {
      const result = await fn();

      // Success - reset circuit
      if (this.state === 'half-open') {
        this.state = 'closed';
        this.failureCount = 0;
        console.log('✅ Circuit breaker CLOSED - service recovered');
      }

      return result;

    } catch (error) {
      this.failureCount++;
      this.lastFailureTime = Date.now();

      if (this.failureCount >= this.failureThreshold) {
        this.state = 'open';
        console.error(`🔴 Circuit breaker OPEN - ${this.failureCount} failures detected`);
      }

      throw error;
    }
  }

  reset() {
    this.state = 'closed';
    this.failureCount = 0;
    this.lastFailureTime = null;
    console.log('🔄 Circuit breaker manually reset');
  }

  getState() {
    return {
      state: this.state,
      failureCount: this.failureCount,
      lastFailureTime: this.lastFailureTime
    };
  }
}
