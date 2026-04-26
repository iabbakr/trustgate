import { cloudinaryClient } from '../lib/cloudinary';

const UPLOAD_PRESET = process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

export const uploadToCloudinary = async (fileUri: string) => {
  const formData = new FormData();
  
  // Extract file type from URI
  const uriParts = fileUri.split('.');
  const fileType = uriParts[uriParts.length - 1];

  formData.append('file', {
    uri: fileUri,
    name: `upload.${fileType}`,
    type: `image/${fileType}`,
  } as any);
  
  formData.append('upload_preset', UPLOAD_PRESET || '');

  try {
    const response = await cloudinaryClient.post('/image/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    
    return response.data.secure_url; // Returns the hosted image URL
  } catch (error: any) {
    console.error('Cloudinary upload error:', error.response?.data || error.message);
    throw error;
  }
};