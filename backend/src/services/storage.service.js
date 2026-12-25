import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';

const UPLOAD_ROOT = path.resolve(process.cwd(), 'uploads');

if (env.storageProvider === 'cloudinary' && env.cloudinary.cloudName) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

function sanitizeExtension(originalName, mimeType) {
  const extFromMime = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'application/pdf': '.pdf',
  }[mimeType];
  if (extFromMime) return extFromMime;
  const rawExt = path.extname(originalName || '').toLowerCase().replace(/[^a-z0-9.]/g, '');
  return rawExt || '.bin';
}

export async function uploadFile(file, folder = 'general') {
  const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '');
  const ext = sanitizeExtension(file.originalname, file.mimetype);
  const fileName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;

  if (env.storageProvider === 'cloudinary' && env.cloudinary.cloudName) {
    const base64 = file.buffer.toString('base64');
    const dataUri = `data:${file.mimetype};base64,${base64}`;
    const result = await cloudinary.uploader.upload(dataUri, {
      folder: `ycp-eduvision/${safeFolder}`,
      resource_type: file.mimetype === 'application/pdf' ? 'raw' : 'image',
    });
    return {
      url: result.secure_url,
      fileName,
      provider: 'cloudinary',
    };
  }

  if (env.storageProvider === 'supabase' && env.supabase.url && env.supabase.serviceRoleKey) {
    const objectPath = `${safeFolder}/${fileName}`;
    const endpoint = `${env.supabase.url.replace(/\/$/, '')}/storage/v1/object/${env.supabase.bucket}/${objectPath}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.supabase.serviceRoleKey}`,
        'Content-Type': file.mimetype,
        'x-upsert': 'false',
      },
      body: file.buffer,
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Supabase storage upload failed (${response.status}): ${errText}`);
    }

    return {
      url: `${env.supabase.url.replace(/\/$/, '')}/storage/v1/object/public/${env.supabase.bucket}/${objectPath}`,
      fileName,
      provider: 'supabase',
    };
  }

  // Local storage fallback for development
  const targetDir = path.join(UPLOAD_ROOT, safeFolder);
  await fs.mkdir(targetDir, { recursive: true });
  const targetPath = path.join(targetDir, fileName);
  await fs.writeFile(targetPath, file.buffer);

  return {
    url: `/uploads/${safeFolder}/${fileName}`,
    fileName,
    provider: 'local',
  };
}
