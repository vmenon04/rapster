/**
 * Enhanced API client with error handling, retries, and type safety
 */
import { config } from './config';
import Cookies from 'js-cookie';

// Types
export interface AudioFile {
  id: number;
  title: string;
  artist: string;
  user_id: string;
  uploader_username?: string;
  file_url: string;
  image_url?: string;
  created_at?: string;
  updated_at?: string;
  
  // Multi-format support
  file_urls?: Record<string, string>;
  hls_url?: string;
  formats_available?: string[];
  
  // Analysis features
  bpm?: number;
  key?: string;
  scale?: string;
  key_strength?: number;
  duration_sec?: number;
  loudness?: number;
  danceability?: number;
  energy?: number;
  mfcc?: number[];
  spectral_contrast?: number[];
  zero_crossing_rate?: number;
  silence_rate?: number;
}

export interface UploadResponse {
  message: string;
  id: number;
  title: string;
  artist: string;
  uploader: string;
  features: Record<string, unknown>;
}

export interface AnalysisResponse {
  filename: string;
  file_size?: number;
  analysis_successful: boolean;
  features: Record<string, unknown>;
}

export interface ApiError {
  detail: string;
  error_type?: string;
  timestamp?: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  full_name?: string;
  is_active: boolean;
  is_verified: boolean;
  profile_image_url?: string;
  bio?: string;
  created_at: string;
  upload_count: number;
}

export interface RegisterData {
  email: string;
  username: string;
  password: string;
  full_name?: string;
}

// Custom error class
export class ApiClientError extends Error {
  constructor(
    message: string,
    public status?: number,
    public errorType?: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

// Utility functions
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const isNetworkError = (error: unknown): boolean => {
  return error instanceof TypeError && error.message.includes('fetch');
};

const getRetryDelay = (attempt: number): number => {
  return Math.min(1000 * Math.pow(2, attempt), 10000); // Exponential backoff, max 10s
};

/**
 * Enhanced fetch wrapper with retry logic and error handling
 */
async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {},
  retries = config.api.retryAttempts
): Promise<T> {
  const url = `${config.api.baseUrl}${endpoint}`;
  
  // Get auth token from cookies
  const accessToken = Cookies.get('access_token');
  
  const defaultOptions: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      ...options.headers,
    },
    ...options,
  };

  // Remove Content-Type for FormData
  if (options.body instanceof FormData) {
    delete (defaultOptions.headers as Record<string, string>)['Content-Type'];
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), config.api.timeout);

      const response = await fetch(url, {
        ...defaultOptions,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let errorData: ApiError;
        try {
          errorData = await response.json();
        } catch {
          errorData = { detail: `HTTP ${response.status}: ${response.statusText}` };
        }

        throw new ApiClientError(
          errorData.detail || 'API request failed',
          response.status,
          errorData.error_type,
          errorData
        );
      }

      // Handle empty responses
      if (response.status === 204 || response.headers.get('content-length') === '0') {
        return {} as T;
      }

      const data = await response.json();
      return data;

    } catch (error) {
      const isLastAttempt = attempt === retries;
      
      if (error instanceof ApiClientError) {
        // Don't retry client errors (4xx)
        if (error.status && error.status >= 400 && error.status < 500) {
          throw error;
        }
        // Retry server errors (5xx) and network errors
        if (!isLastAttempt) {
          await delay(getRetryDelay(attempt));
          continue;
        }
      }
      
      if (isNetworkError(error) && !isLastAttempt) {
        await delay(getRetryDelay(attempt));
        continue;
      }

      // Re-throw on last attempt or non-retryable errors
      if (error instanceof ApiClientError) {
        throw error;
      }
      
      throw new ApiClientError(
        error instanceof Error ? error.message : 'Unknown error occurred',
        undefined,
        'NetworkError'
      );
    }
  }

  throw new ApiClientError('Max retries exceeded');
}

/**
 * API client methods
 */
export const apiClient = {
  // Get all audio files
  async getAudioFiles(): Promise<AudioFile[]> {
    try {
      const files = await apiFetch<AudioFile[]>('/audio/');
      return Array.isArray(files) ? files : [];
    } catch (error) {
      console.error('Failed to fetch audio files:', error);
      if (error instanceof ApiClientError) {
        throw error;
      }
      throw new ApiClientError('Failed to fetch audio files');
    }
  },

  // Get specific audio file
  async getAudioFile(id: number): Promise<AudioFile> {
    if (!id || id <= 0) {
      throw new ApiClientError('Invalid audio file ID');
    }
    
    return apiFetch<AudioFile>(`/audio/${id}`);
  },

  // Upload audio file
  async uploadAudio(
    file: File,
    title: string,
    artist: string,
    image?: File
  ): Promise<UploadResponse> {
    if (!file) {
      throw new ApiClientError('Audio file is required');
    }
    
    if (!title?.trim()) {
      throw new ApiClientError('Title is required');
    }
    
    if (!artist?.trim()) {
      throw new ApiClientError('Artist is required');
    }

    // Validate file size
    if (file.size > config.upload.maxFileSize) {
      throw new ApiClientError(
        `File size exceeds maximum allowed size of ${config.upload.maxFileSize / (1024 * 1024)}MB`
      );
    }

    // Validate file format
    const fileExt = `.${file.name.split('.').pop()?.toLowerCase()}`;
    if (!config.upload.allowedAudioFormats.includes(fileExt as ".mp3" | ".wav" | ".flac" | ".aac" | ".ogg")) {
      throw new ApiClientError(
        `Invalid audio format. Allowed formats: ${config.upload.allowedAudioFormats.join(', ')}`
      );
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title.trim());
    formData.append('artist', artist.trim());
    
    if (image) {
      // Validate image format
      const imageExt = `.${image.name.split('.').pop()?.toLowerCase()}`;
      if (!config.upload.allowedImageFormats.includes(imageExt as ".jpg" | ".jpeg" | ".png" | ".webp")) {
        throw new ApiClientError(
          `Invalid image format. Allowed formats: ${config.upload.allowedImageFormats.join(', ')}`
        );
      }
      formData.append('image', image);
    }

    return apiFetch<UploadResponse>('/audio/upload/', {
      method: 'POST',
      body: formData,
    });
  },

  // Analyze audio file (preview without storing)
  async analyzeAudio(file: File): Promise<AnalysisResponse> {
    if (!file) {
      throw new ApiClientError('Audio file is required');
    }

    const formData = new FormData();
    formData.append('file', file);

    return apiFetch<AnalysisResponse>('/audio/analyze/', {
      method: 'POST',
      body: formData,
    });
  },

  // Delete audio file
  async deleteAudio(id: number): Promise<{ message: string; deleted_id: number }> {
    if (!id || id <= 0) {
      throw new ApiClientError('Invalid audio file ID');
    }

    return apiFetch(`/audio/${id}`, {
      method: 'DELETE',
    });
  },

  // Get signed URLs for a file
  async getSignedUrls(id: number): Promise<{ signed_audio_url: string; signed_image_url?: string }> {
    if (!id || id <= 0) {
      throw new ApiClientError('Invalid audio file ID');
    }

    return apiFetch(`/audio/get-signed-url/${id}`);
  },

  // Health check
  async healthCheck(): Promise<{ status: string; database_accessible: boolean; analysis_available: boolean }> {
    return apiFetch('/audio/health');
  },

  // Get analysis capabilities
  async getAnalysisCapabilities(): Promise<{ analysis_service: string; capabilities: unknown }> {
    return apiFetch('/audio/analysis/metadata');
  },

  // Authentication methods
  async login(email: string, password: string): Promise<AuthTokens> {
    if (!email?.trim()) {
      throw new ApiClientError('Email is required');
    }
    
    if (!password?.trim()) {
      throw new ApiClientError('Password is required');
    }

    return apiFetch<AuthTokens>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password }),
    });
  },

  async register(userData: RegisterData): Promise<AuthTokens> {
    if (!userData.email?.trim()) {
      throw new ApiClientError('Email is required');
    }
    
    if (!userData.username?.trim()) {
      throw new ApiClientError('Username is required');
    }
    
    if (!userData.password?.trim()) {
      throw new ApiClientError('Password is required');
    }

    return apiFetch<AuthTokens>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  },

  async refreshToken(refreshToken: string): Promise<AuthTokens> {
    if (!refreshToken?.trim()) {
      throw new ApiClientError('Refresh token is required');
    }

    return apiFetch<AuthTokens>('/auth/refresh', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${refreshToken}`,
      },
    });
  },

  async getCurrentUser(): Promise<UserProfile> {
    return apiFetch<UserProfile>('/auth/me');
  },

  async getStreamingStatus(audioId: number): Promise<{
    audio_id: number;
    status: string;
    hls_available: boolean;
    multiple_formats_available: boolean;
    formats_available: string[];
    hls_url?: string;
    file_urls?: Record<string, string>;
  }> {
    return apiFetch(`/audio/${audioId}/streaming-status`);
  },
};

// Legacy function for backward compatibility
export async function fetchAudioFiles(): Promise<AudioFile[]> {
  return apiClient.getAudioFiles();
}
  