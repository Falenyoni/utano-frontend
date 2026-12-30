import { useState, type FormEvent } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ModalBackdrop } from '@/shared/components/ModalBackdrop'
import { inputClass, labelClass } from '@/shared/constants/formStyles'
import {
  listFiles, uploadFile, deleteFile, getFileDownloadUrl,
  FILE_ATTACHMENT_TYPES, type FileAttachment, type FileAttachmentType,
} from '@/shared/lib/files/filesApi'
import { useAuth } from '@/shared/lib/auth/AuthContext'

const TYPE_LABELS: Record<string, string> = {
  XRay: 'X-Ray', LabResult: 'Lab Result', ClinicalNote: 'Clinical Note',
  Referral: 'Referral', Prescription: 'Prescription', ConsentForm: 'Consent Form',
  InsuranceDocument: 'Insurance Document', Other: 'Other',
}

const MAX_SIZE_BYTES = 50 * 1024 * 1024
const ACCEPTED_TYPES = 'image/jpeg,image/png,image/webp,image/gif,application/pdf'

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function UploadDocumentModal({
  patientId,
  consultationId,
  initialFile,
  onClose,
}: {
  patientId: string
  consultationId?: string
  initialFile: File
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [file, setFile] = useState<File>(initialFile)
  const [attachmentType, setAttachmentType] = useState<FileAttachmentType>('Other')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  const upload = useMutation({
    mutationFn: () => uploadFile(file, { patientId, consultationId, attachmentType, description: description || null }),
    onSuccess: () => {
      // Prefix match invalidates both the patient-wide list and this visit's scoped list.
      queryClient.invalidateQueries({ queryKey: ['patient-files', patientId] })
      onClose()
    },
    onError: (e: Error) => setError(e.message),
  })

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (file.size > MAX_SIZE_BYTES) { setError('File exceeds the 50 MB limit'); return }
    upload.mutate()
  }

  return (
    <ModalBackdrop onClose={onClose}>
      <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">Upload Document</h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={labelClass}>Type</label>
          <select
            value={attachmentType}
            onChange={(e) => setAttachmentType(e.target.value as FileAttachmentType)}
            className={inputClass}
          >
            {FILE_ATTACHMENT_TYPES.map((t) => (
              <option key={t} value={t}>{TYPE_LABELS[t]}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass}>File</label>
          <div className="flex items-center justify-between rounded-md border border-gray-300 dark:border-gray-600 px-3 py-2">
            <span className="text-sm text-gray-900 dark:text-gray-100 truncate">{file.name}</span>
            <span className="text-xs text-gray-400 shrink-0 ml-2">{formatSize(file.size)}</span>
          </div>
          <label className="inline-block mt-1 text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">
            Choose a different file
            <input
              type="file"
              accept={ACCEPTED_TYPES}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f) }}
              className="sr-only"
            />
          </label>
          <p className="text-xs text-gray-400 mt-1">JPEG, PNG, WebP, GIF or PDF · max 50 MB</p>
        </div>
        <div>
          <label className={labelClass}>Description (optional)</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
          />
        </div>
        {error && <p className="text-xs text-red-500">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 hover:underline">
            Cancel
          </button>
          <button
            type="submit"
            disabled={upload.isPending}
            className="px-4 py-1.5 text-sm font-medium utano-primary text-white rounded-md utano-primary-hover disabled:opacity-50"
          >
            {upload.isPending ? 'Uploading…' : 'Upload'}
          </button>
        </div>
      </form>
    </ModalBackdrop>
  )
}

function ViewDocumentModal({ file, onClose }: { file: FileAttachment; onClose: () => void }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['file-url', file.id],
    queryFn: () => getFileDownloadUrl(file.id),
  })

  const isImage = file.contentType.startsWith('image/')
  const isPdf = file.contentType === 'application/pdf'

  return (
    <ModalBackdrop onClose={onClose} maxWidth="lg">
      <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 truncate pr-6">{file.fileName}</h3>

      {isLoading && <p className="text-sm text-gray-400">Loading...</p>}
      {error && <p className="text-sm text-red-600 dark:text-red-400">Failed to load document.</p>}

      {data && isImage && (
        <img src={data.downloadUrl} alt={file.fileName} className="max-w-full max-h-[70vh] mx-auto rounded-md" />
      )}
      {data && isPdf && (
        <iframe
          src={data.downloadUrl}
          title={file.fileName}
          className="w-full h-[70vh] rounded-md border border-gray-200 dark:border-gray-700"
        />
      )}
      {data && !isImage && !isPdf && (
        <a href={data.downloadUrl} target="_blank" rel="noreferrer" className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
          Download {file.fileName}
        </a>
      )}
    </ModalBackdrop>
  )
}

export function PatientDocuments({
  patientId,
  consultationId,
  title = 'Documents',
}: {
  patientId: string
  consultationId?: string
  title?: string
}) {
  const queryClient = useQueryClient()
  const { hasPermission } = useAuth()
  const canEdit = hasPermission('patients.edit')
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [viewingFile, setViewingFile] = useState<FileAttachment | null>(null)

  const { data: files, isLoading } = useQuery({
    queryKey: ['patient-files', patientId, consultationId ?? null],
    queryFn: () => listFiles(patientId, undefined, consultationId),
  })

  const remove = useMutation({
    mutationFn: deleteFile,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['patient-files', patientId] }),
  })

  function handleDelete(file: FileAttachment) {
    if (window.confirm(`Delete "${file.fileName}"? This cannot be undone.`)) {
      remove.mutate(file.id)
    }
  }

  return (
    <section className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-5 space-y-3">
      {pendingFile && (
        <UploadDocumentModal
          patientId={patientId}
          consultationId={consultationId}
          initialFile={pendingFile}
          onClose={() => setPendingFile(null)}
        />
      )}
      {viewingFile && <ViewDocumentModal file={viewingFile} onClose={() => setViewingFile(null)} />}

      <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">{title}</h3>

      {canEdit && (
        <label
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragOver(false)
            const f = e.dataTransfer.files?.[0]
            if (f) setPendingFile(f)
          }}
          className={`block border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            dragOver
              ? 'border-blue-400 bg-blue-50 dark:bg-blue-950'
              : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
          }`}
        >
          <div className="text-3xl mb-2">📎</div>
          <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
            {consultationId ? 'Attach documents to this visit' : 'Attach documents'}
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
            Drag & drop, or click to choose — lab results, referral letters, scans, PDFs
          </p>
          <span className="inline-block mt-3 text-xs border border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-300 rounded-md px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-gray-800">
            Upload File
          </span>
          <input
            type="file"
            accept={ACCEPTED_TYPES}
            onChange={(e) => { const f = e.target.files?.[0]; if (f) setPendingFile(f) }}
            className="sr-only"
          />
        </label>
      )}

      {isLoading && <p className="text-sm text-gray-400">Loading...</p>}
      {!isLoading && !canEdit && files?.length === 0 && (
        <p className="text-sm text-gray-400">No documents uploaded.</p>
      )}

      {files && files.length > 0 && (
        <div className="space-y-2">
          {files.map((file) => (
            <div key={file.id} className="flex items-center justify-between">
              <button onClick={() => setViewingFile(file)} className="text-left min-w-0 flex-1 hover:underline">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mr-2">
                  {TYPE_LABELS[file.attachmentType] ?? file.attachmentType}
                </span>
                <span className="text-sm text-gray-900 dark:text-gray-100">{file.fileName}</span>
                <span className="text-xs text-gray-400 ml-2">{formatSize(file.sizeBytes)}</span>
              </button>
              {canEdit && (
                <button
                  onClick={() => handleDelete(file)}
                  className="text-xs text-red-500 hover:underline ml-4 shrink-0"
                >
                  Delete
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
