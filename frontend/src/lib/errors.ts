/**
 * Error handling utilities and components
 */
import { toast } from "sonner";

export interface AppError {
  message: string;
  code?: string;
  status?: number;
  details?: unknown;
}

export class AppErrorHandler {
  static handle(error: unknown, context?: string): AppError {
    let appError: AppError;

    if (error && typeof error === 'object' && 'name' in error && error.name === 'ApiClientError') {
      const apiError = error as unknown as { message: string; status?: number; errorType?: string; details?: unknown };
      appError = {
        message: apiError.message,
        status: apiError.status,
        code: apiError.errorType,
        details: apiError.details,
      };
    } else if (error instanceof Error) {
      appError = {
        message: error.message,
        code: 'UNEXPECTED_ERROR',
      };
    } else {
      appError = {
        message: 'An unexpected error occurred',
        code: 'UNKNOWN_ERROR',
      };
    }

    // Log error for debugging
    console.error(`Error in ${context || 'application'}:`, error);

    return appError;
  }

  static showToast(error: AppError, fallbackMessage?: string): void {
    const message = error.message || fallbackMessage || 'Something went wrong';
    
    // Show different toast types based on error status
    if (error.status && error.status >= 400 && error.status < 500) {
      toast.error(message, {
        description: error.code ? `Error: ${error.code}` : undefined,
      });
    } else {
      toast.error(message, {
        description: 'Please try again later',
      });
    }
  }

  static getDisplayMessage(error: AppError): string {
    // Map technical errors to user-friendly messages
    const errorMessages: Record<string, string> = {
      'ValidationError': 'Please check your input and try again',
      'NetworkError': 'Network connection failed. Please check your internet connection',
      'FileUploadError': 'File upload failed. Please try again',
      'AudioAnalysisError': 'Audio analysis failed. The file may be corrupted or in an unsupported format',
      'DatabaseError': 'Data operation failed. Please try again',
    };

    return errorMessages[error.code || ''] || error.message;
  }
}

export const handleError = AppErrorHandler.handle;
export const showErrorToast = AppErrorHandler.showToast;
export const getErrorMessage = AppErrorHandler.getDisplayMessage;
