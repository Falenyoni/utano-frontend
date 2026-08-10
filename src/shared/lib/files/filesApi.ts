import { apiFetch } from '@/shared/lib/api/apiFetch'

export const FILE_ATTACHMENT_TYPES = [
  'XRay', 'LabResult', 'ClinicalNote', 'Referral',
  'Prescription', 'ConsentForm', 'InsuranceDocument', 'Other',
] as const

export type FileAttachmentType = (typeof FILE_ATTACHMENT_TYPES)[number]

export interface FileAttachment {
  id: string
  patientId: string
  consultationId: string | null
  fileName: string
  contentType: string
  sizeBytes: number
  attachmentType: string
  description: string | null
  createdAt: string
}

export interface RequestUploadUrlParams {
  patientId?: string | null
  fileName: string
  contentType: string
  sizeBytes: number
  attachmentType: FileAttachmentType | 'Logo'
  consultationId?: string | null
  description?: string | null
}

export interface RequestUploadUrlResponse {
  fileId: string
  uploadUrl: string
  contentType: string
}

export async function requestUploadUrl(params: RequestUploadUrlParams): Promise<RequestUploadUrlResponse> {
  const res = await apiFetch('/api/files/upload-url', { method: 'POST', body: JSON.stringify(params) })
  if (!res.ok) {
    const err = await res.json().catch(() => null)
    throw new Error(err?.detail ?? 'Failed to prepare upload')
  }
  return res.json()
}

export async function uploadToR2(uploadUrl: string, file: File): Promise<void> {
  const res = await fetch(uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } })
  if (!res.ok) throw new Error('Upload to storage failed')
}

export async function uploadFile(
  file: File,
  params: Omit<RequestUploadUrlParams, 'fileName' | 'contentType' | 'sizeBytes'>,
): Promise<string> {
  const { fileId, uploadUrl } = await requestUploadUrl({
    ...params,
    fileName: file.name,
    contentType: file.type,
    sizeBytes: file.size,
  })
  await uploadToR2(uploadUrl, file)
  return fileId
}

export async function uploadLogo(file: File): Promise<string> {
  return uploadFile(file, { patientId: null, attachmentType: 'Logo' })
}

export async function listFiles(
  patientId: string,
  type?: FileAttachmentType,
  consultationId?: string,
): Promise<FileAttachment[]> {
  const params = new URLSearchParams({ patientId })
  if (type) params.set('type', type)
  if (consultationId) params.set('consultationId', consultationId)
  const res = await apiFetch(`/api/files?${params.toString()}`)
  if (!res.ok) throw new Error('Failed to load documents')
  return res.json()
}

export async function getFileDownloadUrl(id: string): Promise<{ downloadUrl: string; fileName: string; contentType: string }> {
  const res = await apiFetch(`/api/files/${id}/url`)
  if (!res.ok) throw new Error('Failed to get download link')
  return res.json()
}

export async function deleteFile(id: string): Promise<void> {
  const res = await apiFetch(`/api/files/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to delete document')
}
