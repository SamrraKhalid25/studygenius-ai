import { collection, addDoc, getDocs, query, where, orderBy, doc, updateDoc, deleteDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { ChatConversation, ChatMessage } from '@/types'

const COL = 'chatConversations'

export async function saveConversation(conv: Omit<ChatConversation, 'id'>): Promise<ChatConversation> {
  if (!db) throw new Error('Firebase is not configured')
  const ref = await addDoc(collection(db, COL), conv)
  return { id: ref.id, ...conv }
}

export async function listConversations(userId: string): Promise<ChatConversation[]> {
  if (!db) return []
  const snap = await getDocs(query(collection(db, COL), where('userId', '==', userId), orderBy('updatedAt', 'desc')))
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatConversation, 'id'>) }))
}

export async function appendMessage(id: string, messages: ChatMessage[]): Promise<void> {
  if (!db) throw new Error('Firebase is not configured')
  await updateDoc(doc(db, COL, id), { messages, updatedAt: Date.now() })
}

export async function deleteConversation(id: string): Promise<void> {
  if (!db) throw new Error('Firebase is not configured')
  await deleteDoc(doc(db, COL, id))
}
