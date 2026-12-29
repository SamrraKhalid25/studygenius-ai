import type { Request, Response, NextFunction } from 'express'
import { cert, getApps, initializeApp, applicationDefault } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const projectId = process.env.FIREBASE_PROJECT_ID
let clientEmail = process.env.FIREBASE_CLIENT_EMAIL
let privateKey = process.env.FIREBASE_PRIVATE_KEY

// Normalize values copied from a Firebase service-account JSON file.
if (clientEmail) {
  clientEmail = clientEmail
    .replace(/^.*"client_email"\s*:\s*/i, '')
    .replace(/^["']|["']$/g, '')
    .replace(/,$/, '')
    .trim()
}
if (privateKey) {
  privateKey = privateKey
    .replace(/^.*?-----BEGIN PRIVATE KEY-----/s, '-----BEGIN PRIVATE KEY-----')
    .replace(/-----END PRIVATE KEY-----.*$/s, '-----END PRIVATE KEY-----')
    .replace(/\\n/g, '\n')
    .replace(/\r/g, '')
    .trim()
}

const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS
const serverDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const credentialPath = serviceAccountPath
  ? path.isAbsolute(serviceAccountPath)
    ? serviceAccountPath
    : [path.resolve(process.cwd(), serviceAccountPath), path.resolve(serverDir, serviceAccountPath)].find(
        (candidate) => fs.existsSync(candidate),
      )
  : undefined

let credential:
  | ReturnType<typeof cert>
  | ReturnType<typeof applicationDefault>

if (clientEmail && privateKey && projectId) {
  credential = cert({ projectId, clientEmail, privateKey })
} else if (credentialPath) {
  credential = cert(JSON.parse(fs.readFileSync(credentialPath, 'utf8')))
} else {
  credential = applicationDefault()
}

if (!getApps().length) {
  initializeApp({ credential })
}

const adminAuth = getAuth()

export async function verifyToken(req: Request, res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization || ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : ''
    if (!token) return res.status(401).json({ error: 'Missing authorization token.' })
    const decoded = await adminAuth.verifyIdToken(token)
    ;(req as Request & { user?: { uid: string } }).user = { uid: decoded.uid }
    next()
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token.' })
  }
}
