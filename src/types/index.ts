export interface UserProfile {
  uid: string
  name: string
  email: string
  photoURL?: string
  bio?: string
  theme: 'dark' | 'light'
  notifications: {
    studyReminders: boolean
    quizResults: boolean
    weeklyProgress: boolean
  }
  dailyGoalMinutes: number
  createdAt: number
  updatedAt: number
}

export interface DocumentItem {
  id: string
  userId: string
  title: string
  fileName: string
  storagePath: string
  fileSize: number
  pageCount?: number
  uploadedAt: number
  updatedAt: number
  extractedText?: string
  textPreview?: string
  extractionStatus: 'pending' | 'processing' | 'ready' | 'error'
  tags: string[]
  subject?: string
}

export type SummaryType = 'short' | 'detailed' | 'chapter' | 'concepts' | 'keypoints' | 'definitions'

export interface SummaryContent {
  title: string
  overview?: string
  sections?: { heading: string; content: string | string[] }[]
  keyPoints?: string[]
  concepts?: { term: string; explanation: string }[]
  definitions?: { term: string; definition: string }[]
  raw?: string
}

export interface Summary {
  id: string
  userId: string
  documentId: string
  documentTitle: string
  type: SummaryType
  content: SummaryContent
  createdAt: number
}

export interface QuizQuestion {
  id: string
  question: string
  options: string[]
  answerIndex: number
  explanation: string
}

export interface Quiz {
  id: string
  userId: string
  documentId: string
  documentTitle: string
  title: string
  difficulty: 'easy' | 'medium' | 'hard'
  numQuestions: number
  questions: QuizQuestion[]
  createdAt: number
}

export interface QuizAttempt {
  id: string
  userId: string
  quizId: string
  documentId: string
  documentTitle: string
  quizTitle: string
  answers: (number | null)[]
  score: number
  total: number
  percentage: number
  timeTakenSec: number
  completedAt: number
}

export interface Flashcard {
  id: string
  front: string
  back: string
  status: 'new' | 'known' | 'review'
}

export interface FlashcardDeck {
  id: string
  userId: string
  documentId: string
  documentTitle: string
  title: string
  cards: Flashcard[]
  createdAt: number
  updatedAt: number
}

export interface StudySession {
  id: string
  userId: string
  documentId?: string
  documentTitle?: string
  type: 'reading' | 'quiz' | 'flashcards' | 'chat' | 'summary'
  durationMinutes: number
  startedAt: number
  endedAt: number
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: number
}

export interface ChatConversation {
  id: string
  userId: string
  documentId: string
  documentTitle: string
  title: string
  messages: ChatMessage[]
  createdAt: number
  updatedAt: number
}

export interface StudyGoal {
  id: string
  userId: string
  date: string // YYYY-MM-DD
  targetMinutes: number
  completedMinutes: number
  completed: boolean
}

export type NavItem = {
  label: string
  path: string
  icon: string
}
