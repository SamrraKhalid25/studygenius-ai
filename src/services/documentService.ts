import {
  collection, doc, addDoc, getDoc, getDocs, updateDoc, deleteDoc, query, where, orderBy, serverTimestamp,
} from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { DocumentItem } from '@/types'
import { extractPdfText } from '@/lib/pdf'
import { saveLocalPdf, deleteLocalPdf, getLocalPdf } from '@/lib/localPdfStore'

const COL = 'documents'

export async function listDocuments(userId: string): Promise<DocumentItem[]> {
  if (!db) return []
  const q = query(collection(db, COL), where('userId', '==', userId), orderBy('uploadedAt', 'desc'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DocumentItem, 'id'>) }))
}

export async function getDocument(id: string): Promise<DocumentItem | null> {
  if (!db) return null
  const snap = await getDoc(doc(db, COL, id))
  if (!snap.exists()) return null
  return { id: snap.id, ...(snap.data() as Omit<DocumentItem, 'id'>) }
}

export async function uploadDocument(userId: string, file: File, onProgress?: (msg: string) => void): Promise<DocumentItem> {
  if (!db) throw new Error('Firebase is not configured')
  if (file.type !== 'application/pdf') throw new Error('Only PDF files are supported.')
  if (file.size > 15 * 1024 * 1024) throw new Error('PDF is too large (max 15MB).')

  onProgress?.('Extracting text from PDF...')
  let extractedText = ''
  let pageCount: number | undefined
  let extractionStatus: DocumentItem['extractionStatus'] = 'processing'
  try {
    const result = await extractPdfText(file, 80000)
    extractedText = result.text
    pageCount = result.pageCount
    extractionStatus = extractedText ? 'ready' : 'error'
  } catch (e) {
    console.error('PDF extraction failed', e)
    extractionStatus = 'error'
  }

  onProgress?.('Saving document...')
  const title = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ').trim() || 'Untitled Document'
  const payload = {
    userId,
    title,
    fileName: file.name,
    storagePath: '', // Option B: no Firebase Storage
    fileSize: file.size,
    pageCount: pageCount || null,
    uploadedAt: Date.now(),
    updatedAt: Date.now(),
    extractedText: extractedText || '',
    textPreview: (extractedText || '').slice(0, 280),
    extractionStatus,
    tags: [] as string[],
    subject: '',
    uploadedAtServer: serverTimestamp(),
  }
  const ref = await addDoc(collection(db, COL), payload)

  // Save PDF locally for preview (Option B)
  try {
    await saveLocalPdf(ref.id, file)
  } catch (e) {
    console.warn('Local PDF save failed (preview may be unavailable after refresh)', e)
  }

  return { id: ref.id, ...(payload as unknown as Omit<DocumentItem, 'id'>) }
}

export async function deleteDocument(item: DocumentItem): Promise<void> {
  if (!db) throw new Error('Firebase is not configured')
  await deleteDoc(doc(db, COL, item.id))
  await deleteLocalPdf(item.id).catch(() => {})
}

export async function renameDocument(id: string, title: string): Promise<void> {
  if (!db) throw new Error('Firebase is not configured')
  await updateDoc(doc(db, COL, id), { title, updatedAt: Date.now() })
}

export async function updateDocumentMeta(id: string, data: { title?: string; subject?: string; tags?: string[] }): Promise<void> {
  if (!db) throw new Error('Firebase is not configured')
  await updateDoc(doc(db, COL, id), { ...data, updatedAt: Date.now() })
}

export async function getDocumentPdfBlob(id: string): Promise<Blob | null> {
  return getLocalPdf(id)
}
