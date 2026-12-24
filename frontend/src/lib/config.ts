/**
 * Environment configuration for the frontend application
 */

export const config = {
  // API Configuration
  api: {
    baseUrl: process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000",
    timeout: 30000, // 30 seconds
    retryAttempts: 3,
  },
  
  // File upload constraints
  upload: {
    maxFileSize: 100 * 1024 * 1024, // 100MB
    allowedAudioFormats: ['.mp3', '.wav', '.flac', '.aac', '.ogg'],
    allowedImageFormats: ['.jpg', '.jpeg', '.png', '.webp'],
    maxTitleLength: 255,
    maxArtistLength: 255,
  },
  
  // Audio player settings
  player: {
    defaultVolume: 0.7,
    seekStepSize: 10, // seconds
    visualizerEnabled: true,
  },
  
  // UI Configuration
  ui: {
    itemsPerPage: 20,
    animationDuration: 300,
    toastDuration: 4000,
    debounceDelay: 300,
  },
  
  // Feature flags
  features: {
    audioAnalysis: true,
    waveformVisualization: true,
    darkMode: false, // TODO: Implement dark mode
    socialFeatures: false, // TODO: Implement social features
  },
  
  // External services
  external: {
    // Add external service URLs here when needed
  },
} as const;

export type Config = typeof config;
