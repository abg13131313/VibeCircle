/**
 * Error Logging Service
 * Week 4: Comprehensive error tracking and monitoring
 */

import { supabase } from '../config/supabase';

export type ErrorType =
  | 'oauth_error'
  | 'publish_error'
  | 'api_error'
  | 'validation_error'
  | 'network_error'
  | 'auth_error'
  | 'rate_limit_error'
  | 'unknown_error';

export type ErrorSeverity = 'info' | 'warning' | 'error' | 'critical';

export interface ErrorLogEntry {
  error_type: ErrorType;
  error_message: string;
  error_stack?: string;
  component?: string;
  operation?: string;
  platform?: string;
  request_data?: any;
  response_data?: any;
  user_agent?: string;
  severity?: ErrorSeverity;
  brand_id?: string;
}

export interface ErrorLog extends ErrorLogEntry {
  id: string;
  user_id: string;
  is_resolved: boolean;
  resolved_at?: string;
  resolution_notes?: string;
  created_at: string;
}

class ErrorLogger {
  /**
   * Log an error to the database
   */
  async log(entry: ErrorLogEntry): Promise<void> {
    try {
      // Get current user
      const {
        data: { user },
      } = await supabase.auth.getUser();

      // Sanitize sensitive data
      const sanitizedEntry = this.sanitizeData(entry);

      const errorLog = {
        ...sanitizedEntry,
        user_id: user?.id,
        user_agent: navigator.userAgent,
        severity: entry.severity || 'error',
        created_at: new Date().toISOString(),
      };

      const { error } = await supabase.from('error_logs').insert([errorLog]);

      if (error) {
        console.error('❌ Failed to log error to database:', error);
        // Fall back to console logging
        this.logToConsole(entry);
      } else {
        console.log(`📝 Error logged: ${entry.error_type} - ${entry.error_message}`);
      }
    } catch (error) {
      console.error('❌ Error logger failed:', error);
      this.logToConsole(entry);
    }
  }

  /**
   * Log OAuth-related errors
   */
  async logOAuthError(
    platform: string,
    message: string,
    error: any,
    brandId?: string
  ): Promise<void> {
    await this.log({
      error_type: 'oauth_error',
      error_message: message,
      error_stack: error?.stack || error?.toString(),
      component: 'SocialAuth',
      platform,
      brand_id: brandId,
      severity: 'error',
      request_data: {
        platform,
        timestamp: new Date().toISOString(),
      },
      response_data: this.extractErrorResponse(error),
    });
  }

  /**
   * Log publishing errors
   */
  async logPublishError(
    platform: string,
    contentId: string,
    message: string,
    error: any,
    brandId?: string
  ): Promise<void> {
    await this.log({
      error_type: 'publish_error',
      error_message: message,
      error_stack: error?.stack || error?.toString(),
      component: 'SocialPublisher',
      operation: 'publish',
      platform,
      brand_id: brandId,
      severity: 'error',
      request_data: {
        content_id: contentId,
        platform,
      },
      response_data: this.extractErrorResponse(error),
    });
  }

  /**
   * Log API errors
   */
  async logApiError(
    apiName: string,
    endpoint: string,
    message: string,
    error: any,
    brandId?: string
  ): Promise<void> {
    await this.log({
      error_type: 'api_error',
      error_message: message,
      error_stack: error?.stack || error?.toString(),
      component: apiName,
      operation: 'api_call',
      severity: 'error',
      brand_id: brandId,
      request_data: {
        endpoint,
        timestamp: new Date().toISOString(),
      },
      response_data: this.extractErrorResponse(error),
    });
  }

  /**
   * Log rate limit errors
   */
  async logRateLimitError(
    platform: string,
    message: string,
    retryAfter?: number,
    brandId?: string
  ): Promise<void> {
    await this.log({
      error_type: 'rate_limit_error',
      error_message: message,
      component: 'RateLimiter',
      platform,
      brand_id: brandId,
      severity: 'warning',
      request_data: {
        platform,
        retry_after: retryAfter,
        timestamp: new Date().toISOString(),
      },
    });
  }

  /**
   * Log validation errors
   */
  async logValidationError(
    component: string,
    message: string,
    validationErrors: any,
    brandId?: string
  ): Promise<void> {
    await this.log({
      error_type: 'validation_error',
      error_message: message,
      component,
      operation: 'validation',
      severity: 'warning',
      brand_id: brandId,
      request_data: validationErrors,
    });
  }

  /**
   * Log network errors
   */
  async logNetworkError(
    component: string,
    message: string,
    error: any,
    brandId?: string
  ): Promise<void> {
    await this.log({
      error_type: 'network_error',
      error_message: message,
      error_stack: error?.stack || error?.toString(),
      component,
      severity: 'error',
      brand_id: brandId,
      response_data: this.extractErrorResponse(error),
    });
  }

  /**
   * Get recent errors for a user
   */
  async getRecentErrors(limit: number = 50): Promise<ErrorLog[]> {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return [];

    const { data, error } = await supabase
      .from('error_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('❌ Failed to fetch error logs:', error);
      return [];
    }

    return data || [];
  }

  /**
   * Get unresolved errors
   */
  async getUnresolvedErrors(): Promise<ErrorLog[]> {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return [];

    const { data, error } = await supabase
      .from('error_logs')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_resolved', false)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Failed to fetch unresolved errors:', error);
      return [];
    }

    return data || [];
  }

  /**
   * Get errors by type
   */
  async getErrorsByType(errorType: ErrorType, limit: number = 50): Promise<ErrorLog[]> {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return [];

    const { data, error } = await supabase
      .from('error_logs')
      .select('*')
      .eq('user_id', user.id)
      .eq('error_type', errorType)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('❌ Failed to fetch errors by type:', error);
      return [];
    }

    return data || [];
  }

  /**
   * Get errors by platform
   */
  async getErrorsByPlatform(platform: string, limit: number = 50): Promise<ErrorLog[]> {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return [];

    const { data, error } = await supabase
      .from('error_logs')
      .select('*')
      .eq('user_id', user.id)
      .eq('platform', platform)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('❌ Failed to fetch errors by platform:', error);
      return [];
    }

    return data || [];
  }

  /**
   * Mark error as resolved
   */
  async resolveError(errorId: string, resolutionNotes?: string): Promise<void> {
    const { error } = await supabase
      .from('error_logs')
      .update({
        is_resolved: true,
        resolved_at: new Date().toISOString(),
        resolution_notes: resolutionNotes,
      })
      .eq('id', errorId);

    if (error) {
      console.error('❌ Failed to resolve error:', error);
      throw error;
    }

    console.log(`✅ Error ${errorId} marked as resolved`);
  }

  /**
   * Get error statistics
   */
  async getErrorStats(): Promise<{
    total: number;
    unresolved: number;
    byType: Record<ErrorType, number>;
    bySeverity: Record<ErrorSeverity, number>;
    byPlatform: Record<string, number>;
  }> {
    const errors = await this.getRecentErrors(1000);

    const stats = {
      total: errors.length,
      unresolved: errors.filter((e) => !e.is_resolved).length,
      byType: {} as Record<ErrorType, number>,
      bySeverity: {} as Record<ErrorSeverity, number>,
      byPlatform: {} as Record<string, number>,
    };

    errors.forEach((error) => {
      // Count by type
      stats.byType[error.error_type] = (stats.byType[error.error_type] || 0) + 1;

      // Count by severity
      const severity = (error.severity || 'error') as ErrorSeverity;
      stats.bySeverity[severity] = (stats.bySeverity[severity] || 0) + 1;

      // Count by platform
      if (error.platform) {
        stats.byPlatform[error.platform] = (stats.byPlatform[error.platform] || 0) + 1;
      }
    });

    return stats;
  }

  /**
   * Sanitize sensitive data before logging
   */
  private sanitizeData(entry: ErrorLogEntry): ErrorLogEntry {
    const sanitized = { ...entry };

    // Remove sensitive fields from request/response data
    const sensitiveFields = [
      'password',
      'token',
      'access_token',
      'refresh_token',
      'api_key',
      'secret',
      'authorization',
    ];

    if (sanitized.request_data) {
      sanitized.request_data = this.removeSensitiveFields(
        sanitized.request_data,
        sensitiveFields
      );
    }

    if (sanitized.response_data) {
      sanitized.response_data = this.removeSensitiveFields(
        sanitized.response_data,
        sensitiveFields
      );
    }

    return sanitized;
  }

  /**
   * Remove sensitive fields from object
   */
  private removeSensitiveFields(obj: any, fields: string[]): any {
    if (!obj || typeof obj !== 'object') return obj;

    const cleaned = { ...obj };

    Object.keys(cleaned).forEach((key) => {
      const lowerKey = key.toLowerCase();
      if (fields.some((field) => lowerKey.includes(field))) {
        cleaned[key] = '[REDACTED]';
      } else if (typeof cleaned[key] === 'object') {
        cleaned[key] = this.removeSensitiveFields(cleaned[key], fields);
      }
    });

    return cleaned;
  }

  /**
   * Extract error response from error object
   */
  private extractErrorResponse(error: any): any {
    if (!error) return null;

    return {
      message: error.message,
      status: error.status || error.statusCode,
      code: error.code,
      name: error.name,
      data: error.response?.data || error.data,
    };
  }

  /**
   * Fallback: Log to console
   */
  private logToConsole(entry: ErrorLogEntry): void {
    const emoji = this.getSeverityEmoji(entry.severity || 'error');
    console.error(
      `${emoji} [${entry.error_type}] ${entry.component || 'Unknown'}: ${entry.error_message}`,
      entry
    );
  }

  /**
   * Get emoji for severity level
   */
  private getSeverityEmoji(severity: ErrorSeverity): string {
    const emojis: Record<ErrorSeverity, string> = {
      info: 'ℹ️',
      warning: '⚠️',
      error: '❌',
      critical: '🚨',
    };
    return emojis[severity] || '❌';
  }

  /**
   * Log info message
   */
  async info(message: string, component?: string, data?: any): Promise<void> {
    await this.log({
      error_type: 'unknown_error',
      error_message: message,
      component,
      severity: 'info',
      request_data: data,
    });
  }

  /**
   * Log warning message
   */
  async warn(message: string, component?: string, data?: any): Promise<void> {
    await this.log({
      error_type: 'unknown_error',
      error_message: message,
      component,
      severity: 'warning',
      request_data: data,
    });
  }
}

export const errorLogger = new ErrorLogger();
