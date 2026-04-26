import axios from "axios";

const CLOUD_NAME = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;

if (!CLOUD_NAME) {
  console.warn("[Cloudinary] EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME is not set.");
}

export const cloudinaryClient = axios.create({
  baseURL: `https://api.cloudinary.com/v1_1/${CLOUD_NAME}`,
  timeout: 30_000,
});