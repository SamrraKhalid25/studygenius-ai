import { collection, addDoc, getDocs, query, where, orderBy, doc, updateDoc, deleteDoc } from 'firebase/firestore'
import { db } from '@/lib/firebase'
import type { FlashcardDeck, Flashcard } from '@/types'

const COL = 'flashcardDecks'

export async function saveDeck(deck: Omit<FlashcardDeck, 'id'>): Promise<FlashcardDeck> {
  if (!db) throw new Error('Firebase is not configured')
  const ref = await addDoc(collection(db, COL), deck)
  return { id: ref.id, ...deck }
}

export async function listDecks(userId: string): Promise<FlashcardDeck[]> {
  if (!db) return []
  const snap = await getDocs(query(collection(db, COL), where('userId', '==', userId), orderBy('createdAt', 'desc')))
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FlashcardDeck, 'id'>) }))
}

export async function updateDeckCards(id: string, cards: Flashcard[]): Promise<void> {
  if (!db) throw new Error('Firebase is not configured')
  await updateDoc(doc(db, COL, id), { cards, updatedAt: Date.now() })
}

export async function deleteDeck(id: string): Promise<void> {
  if (!db) throw new Error('Firebase is not configured')
  await deleteDoc(doc(db, COL, id))
}
