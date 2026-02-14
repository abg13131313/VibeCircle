/**
 * Scheduling Service
 * Handles background job scheduling and auto-publishing of content
 */

import type { ScheduledPost } from '../../types';

interface ScheduledJob {
  id: string;
  postId: string;
  scheduledTime: Date;
  callback: () => Promise<void>;
  retryCount: number;
  status: 'pending' | 'running' | 'completed' | 'failed';
}

class SchedulerService {
  private jobs: Map<string, ScheduledJob> = new Map();
  private checkInterval: number = 60000; // Check every minute
  private intervalId: NodeJS.Timeout | null = null;
  private isRunning: boolean = false;
  private listeners: Map<string, Set<(status: string, error?: string) => void>> = new Map();

  /**
   * Start the scheduler background service
   */
  start(): void {
    if (this.isRunning) {
      console.log('⏰ Scheduler already running');
      return;
    }

    console.log('⏰ Starting scheduler service...');
    this.isRunning = true;
    this.intervalId = setInterval(() => this.checkScheduledJobs(), this.checkInterval);

    // Run immediately on start
    this.checkScheduledJobs();
  }

  /**
   * Stop the scheduler background service
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log('⏰ Scheduler service stopped');
  }

  /**
   * Schedule a post for auto-publishing
   */
  schedulePost(
    post: ScheduledPost,
    publishCallback: (postId: string) => Promise<void>
  ): string {
    const jobId = `job_${post.id}_${Date.now()}`;
    const scheduledTime = new Date(post.scheduled_time);

    const job: ScheduledJob = {
      id: jobId,
      postId: post.id,
      scheduledTime,
      callback: async () => {
        try {
          await publishCallback(post.id);
          this.notifyListeners(post.id, 'published');
        } catch (error: any) {
          console.error(`❌ Failed to publish post ${post.id}:`, error);
          throw error;
        }
      },
      retryCount: 0,
      status: 'pending',
    };

    this.jobs.set(jobId, job);
    console.log(`📅 Scheduled job ${jobId} for ${scheduledTime.toISOString()}`);

    return jobId;
  }

  /**
   * Cancel a scheduled job
   */
  cancelJob(jobId: string): boolean {
    const job = this.jobs.get(jobId);
    if (!job) {
      return false;
    }

    if (job.status === 'running') {
      console.warn(`⚠️ Cannot cancel job ${jobId} - already running`);
      return false;
    }

    this.jobs.delete(jobId);
    console.log(`🚫 Cancelled job ${jobId}`);
    return true;
  }

  /**
   * Get all scheduled jobs
   */
  getScheduledJobs(): ScheduledJob[] {
    return Array.from(this.jobs.values());
  }

  /**
   * Get jobs for a specific post
   */
  getJobsForPost(postId: string): ScheduledJob[] {
    return Array.from(this.jobs.values()).filter(job => job.postId === postId);
  }

  /**
   * Check and execute due jobs
   */
  private async checkScheduledJobs(): Promise<void> {
    const now = new Date();
    const dueJobs = Array.from(this.jobs.values()).filter(
      job => job.status === 'pending' && job.scheduledTime <= now
    );

    if (dueJobs.length === 0) {
      return;
    }

    console.log(`⏰ Found ${dueJobs.length} due job(s)`);

    for (const job of dueJobs) {
      await this.executeJob(job);
    }
  }

  /**
   * Execute a scheduled job
   */
  private async executeJob(job: ScheduledJob): Promise<void> {
    const maxRetries = 3;

    try {
      job.status = 'running';
      this.notifyListeners(job.postId, 'publishing');

      console.log(`▶️ Executing job ${job.id}`);
      await job.callback();

      job.status = 'completed';
      this.jobs.delete(job.id);

      console.log(`✅ Job ${job.id} completed successfully`);
    } catch (error: any) {
      job.retryCount++;

      if (job.retryCount >= maxRetries) {
        job.status = 'failed';
        this.jobs.delete(job.id);
        this.notifyListeners(job.postId, 'failed', error.message);
        console.error(`❌ Job ${job.id} failed after ${maxRetries} retries`);
      } else {
        // Retry with exponential backoff
        const delay = Math.pow(2, job.retryCount) * 1000;
        console.log(`🔄 Retrying job ${job.id} in ${delay}ms (attempt ${job.retryCount}/${maxRetries})`);

        setTimeout(() => {
          job.status = 'pending';
        }, delay);
      }
    }
  }

  /**
   * Add a listener for post status changes
   */
  addListener(postId: string, callback: (status: string, error?: string) => void): void {
    if (!this.listeners.has(postId)) {
      this.listeners.set(postId, new Set());
    }
    this.listeners.get(postId)!.add(callback);
  }

  /**
   * Remove a listener
   */
  removeListener(postId: string, callback: (status: string, error?: string) => void): void {
    const listeners = this.listeners.get(postId);
    if (listeners) {
      listeners.delete(callback);
      if (listeners.size === 0) {
        this.listeners.delete(postId);
      }
    }
  }

  /**
   * Notify all listeners for a post
   */
  private notifyListeners(postId: string, status: string, error?: string): void {
    const listeners = this.listeners.get(postId);
    if (listeners) {
      listeners.forEach(callback => callback(status, error));
    }
  }

  /**
   * Get scheduler statistics
   */
  getStats(): {
    isRunning: boolean;
    totalJobs: number;
    pendingJobs: number;
    runningJobs: number;
    completedJobs: number;
    failedJobs: number;
  } {
    const jobs = Array.from(this.jobs.values());
    return {
      isRunning: this.isRunning,
      totalJobs: jobs.length,
      pendingJobs: jobs.filter(j => j.status === 'pending').length,
      runningJobs: jobs.filter(j => j.status === 'running').length,
      completedJobs: jobs.filter(j => j.status === 'completed').length,
      failedJobs: jobs.filter(j => j.status === 'failed').length,
    };
  }

  /**
   * Reschedule a job (useful for updating scheduled time)
   */
  rescheduleJob(jobId: string, newScheduledTime: Date): boolean {
    const job = this.jobs.get(jobId);
    if (!job || job.status !== 'pending') {
      return false;
    }

    job.scheduledTime = newScheduledTime;
    console.log(`🔄 Rescheduled job ${jobId} to ${newScheduledTime.toISOString()}`);
    return true;
  }
}

// Export singleton instance
export const scheduler = new SchedulerService();

// Auto-start the scheduler
if (typeof window !== 'undefined') {
  scheduler.start();

  // Stop scheduler when page unloads
  window.addEventListener('beforeunload', () => {
    scheduler.stop();
  });
}
