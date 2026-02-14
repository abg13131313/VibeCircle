/**
 * Background Job Queue System
 * Manages asynchronous tasks with retry logic and priority queuing
 */

export type JobPriority = 'low' | 'medium' | 'high' | 'critical';
export type JobStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';

export interface Job<T = any> {
  id: string;
  type: string;
  priority: JobPriority;
  status: JobStatus;
  data: T;
  retryCount: number;
  maxRetries: number;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
}

export interface JobHandler<T = any> {
  type: string;
  handler: (job: Job<T>) => Promise<void>;
}

class JobQueueService {
  private queue: Map<string, Job> = new Map();
  private handlers: Map<string, JobHandler['handler']> = new Map();
  private processing: Set<string> = new Set();
  private maxConcurrent: number = 3;
  private isRunning: boolean = false;
  private checkInterval: number = 5000; // Check every 5 seconds
  private intervalId: NodeJS.Timeout | null = null;
  private listeners: Set<(event: string, job: Job) => void> = new Set();

  /**
   * Start processing jobs in the queue
   */
  start(): void {
    if (this.isRunning) {
      console.log('🔧 Job queue already running');
      return;
    }

    console.log('🔧 Starting job queue service...');
    this.isRunning = true;
    this.intervalId = setInterval(() => this.processQueue(), this.checkInterval);

    // Process immediately on start
    this.processQueue();
  }

  /**
   * Stop processing jobs
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log('🔧 Job queue service stopped');
  }

  /**
   * Register a job handler
   */
  registerHandler<T = any>(type: string, handler: (job: Job<T>) => Promise<void>): void {
    this.handlers.set(type, handler);
    console.log(`📝 Registered handler for job type: ${type}`);
  }

  /**
   * Add a job to the queue
   */
  addJob<T = any>(
    type: string,
    data: T,
    options: {
      priority?: JobPriority;
      maxRetries?: number;
      id?: string;
    } = {}
  ): string {
    const jobId = options.id || `job_${type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const job: Job<T> = {
      id: jobId,
      type,
      priority: options.priority || 'medium',
      status: 'queued',
      data,
      retryCount: 0,
      maxRetries: options.maxRetries || 3,
      createdAt: new Date(),
    };

    this.queue.set(jobId, job);
    console.log(`➕ Added job ${jobId} (${type}) to queue with priority ${job.priority}`);

    this.emit('job:added', job);

    // Trigger immediate processing if queue was idle
    if (this.isRunning && this.processing.size < this.maxConcurrent) {
      this.processQueue();
    }

    return jobId;
  }

  /**
   * Get job by ID
   */
  getJob(jobId: string): Job | undefined {
    return this.queue.get(jobId);
  }

  /**
   * Get all jobs
   */
  getAllJobs(): Job[] {
    return Array.from(this.queue.values());
  }

  /**
   * Get jobs by status
   */
  getJobsByStatus(status: JobStatus): Job[] {
    return Array.from(this.queue.values()).filter(job => job.status === status);
  }

  /**
   * Get jobs by type
   */
  getJobsByType(type: string): Job[] {
    return Array.from(this.queue.values()).filter(job => job.type === type);
  }

  /**
   * Cancel a job
   */
  cancelJob(jobId: string): boolean {
    const job = this.queue.get(jobId);
    if (!job) {
      return false;
    }

    if (job.status === 'running') {
      console.warn(`⚠️ Cannot cancel job ${jobId} - already running`);
      return false;
    }

    job.status = 'cancelled';
    this.emit('job:cancelled', job);
    console.log(`🚫 Cancelled job ${jobId}`);

    return true;
  }

  /**
   * Remove a job from the queue
   */
  removeJob(jobId: string): boolean {
    const job = this.queue.get(jobId);
    if (!job) {
      return false;
    }

    if (job.status === 'running') {
      console.warn(`⚠️ Cannot remove job ${jobId} - currently running`);
      return false;
    }

    this.queue.delete(jobId);
    this.emit('job:removed', job);
    console.log(`🗑️ Removed job ${jobId}`);

    return true;
  }

  /**
   * Clear completed and failed jobs
   */
  clearCompletedJobs(): number {
    const jobsToRemove = Array.from(this.queue.values()).filter(
      job => job.status === 'completed' || job.status === 'failed' || job.status === 'cancelled'
    );

    jobsToRemove.forEach(job => this.queue.delete(job.id));

    console.log(`🧹 Cleared ${jobsToRemove.length} completed/failed jobs`);
    return jobsToRemove.length;
  }

  /**
   * Process the job queue
   */
  private async processQueue(): Promise<void> {
    if (this.processing.size >= this.maxConcurrent) {
      return;
    }

    // Get queued jobs sorted by priority
    const queuedJobs = this.getJobsByStatus('queued').sort((a, b) => {
      const priorityOrder: Record<JobPriority, number> = {
        critical: 4,
        high: 3,
        medium: 2,
        low: 1,
      };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });

    const availableSlots = this.maxConcurrent - this.processing.size;
    const jobsToProcess = queuedJobs.slice(0, availableSlots);

    for (const job of jobsToProcess) {
      this.processJob(job);
    }
  }

  /**
   * Process a single job
   */
  private async processJob(job: Job): Promise<void> {
    const handler = this.handlers.get(job.type);

    if (!handler) {
      console.error(`❌ No handler registered for job type: ${job.type}`);
      job.status = 'failed';
      job.error = `No handler registered for job type: ${job.type}`;
      this.emit('job:failed', job);
      return;
    }

    this.processing.add(job.id);
    job.status = 'running';
    job.startedAt = new Date();
    this.emit('job:started', job);

    console.log(`▶️ Processing job ${job.id} (${job.type})`);

    try {
      await handler(job);

      job.status = 'completed';
      job.completedAt = new Date();
      this.emit('job:completed', job);

      console.log(`✅ Job ${job.id} completed successfully`);

      // Auto-remove completed jobs after a delay
      setTimeout(() => {
        this.removeJob(job.id);
      }, 60000); // Remove after 1 minute

    } catch (error: any) {
      console.error(`❌ Job ${job.id} failed:`, error);

      job.retryCount++;
      job.error = error.message || String(error);

      if (job.retryCount >= job.maxRetries) {
        job.status = 'failed';
        this.emit('job:failed', job);
        console.error(`❌ Job ${job.id} failed after ${job.maxRetries} retries`);
      } else {
        // Retry with exponential backoff
        const delay = Math.pow(2, job.retryCount) * 1000;
        console.log(`🔄 Retrying job ${job.id} in ${delay}ms (attempt ${job.retryCount}/${job.maxRetries})`);

        setTimeout(() => {
          job.status = 'queued';
          this.emit('job:retry', job);
        }, delay);
      }
    } finally {
      this.processing.delete(job.id);
    }

    // Continue processing if there are more jobs
    if (this.getJobsByStatus('queued').length > 0) {
      this.processQueue();
    }
  }

  /**
   * Add event listener
   */
  addEventListener(listener: (event: string, job: Job) => void): void {
    this.listeners.add(listener);
  }

  /**
   * Remove event listener
   */
  removeEventListener(listener: (event: string, job: Job) => void): void {
    this.listeners.delete(listener);
  }

  /**
   * Emit an event
   */
  private emit(event: string, job: Job): void {
    this.listeners.forEach(listener => listener(event, job));
  }

  /**
   * Get queue statistics
   */
  getStats(): {
    total: number;
    queued: number;
    running: number;
    completed: number;
    failed: number;
    cancelled: number;
    processing: number;
  } {
    const jobs = Array.from(this.queue.values());
    return {
      total: jobs.length,
      queued: jobs.filter(j => j.status === 'queued').length,
      running: jobs.filter(j => j.status === 'running').length,
      completed: jobs.filter(j => j.status === 'completed').length,
      failed: jobs.filter(j => j.status === 'failed').length,
      cancelled: jobs.filter(j => j.status === 'cancelled').length,
      processing: this.processing.size,
    };
  }

  /**
   * Set maximum concurrent jobs
   */
  setMaxConcurrent(max: number): void {
    if (max < 1) {
      throw new Error('Max concurrent jobs must be at least 1');
    }
    this.maxConcurrent = max;
    console.log(`⚙️ Set max concurrent jobs to ${max}`);
  }
}

// Export singleton instance
export const jobQueue = new JobQueueService();

// Auto-start the job queue
if (typeof window !== 'undefined') {
  jobQueue.start();

  // Stop job queue when page unloads
  window.addEventListener('beforeunload', () => {
    jobQueue.stop();
  });
}

// Register common job handlers
jobQueue.registerHandler('publish_post', async (job) => {
  const { postId, channel } = job.data;
  console.log(`📤 Publishing post ${postId} to ${channel}`);

  // Simulate API call
  await new Promise(resolve => setTimeout(resolve, 2000));

  // In a real implementation, this would call the actual API
  console.log(`✅ Post ${postId} published to ${channel}`);
});

jobQueue.registerHandler('schedule_post', async (job) => {
  const { postId, scheduledTime } = job.data;
  console.log(`📅 Scheduling post ${postId} for ${scheduledTime}`);

  // Simulate scheduling
  await new Promise(resolve => setTimeout(resolve, 1000));

  console.log(`✅ Post ${postId} scheduled`);
});

jobQueue.registerHandler('delete_post', async (job) => {
  const { postId, channel } = job.data;
  console.log(`🗑️ Deleting post ${postId} from ${channel}`);

  // Simulate API call
  await new Promise(resolve => setTimeout(resolve, 1500));

  console.log(`✅ Post ${postId} deleted from ${channel}`);
});
