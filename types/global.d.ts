// Fixes "Cannot find module 'resend'"
declare module 'resend';

// Fixes "Cannot find name 'process'" when using process.env
declare namespace NodeJS {
  interface ProcessEnv {
    RESEND_API_KEY: string;
    EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME: string;
    EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET: string;
  }
}