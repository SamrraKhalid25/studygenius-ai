import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { verifyToken } from './auth.js'
import { aiRouter } from './routes/ai.js'

const app = express()
const port = Number(process.env.PORT || 5001)
const rawOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)
const allowedOrigins: string[] | boolean = rawOrigins.includes('*') ? true : rawOrigins

app.use(helmet())
app.use(cors({ origin: allowedOrigins, credentials: true }))
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'StudyGenius AI API' }))
app.use('/api/ai', verifyToken, aiRouter)

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err)
  res.status(500).json({ error: 'Internal server error.' })
})

app.listen(port, () => {
  console.log(`StudyGenius AI API listening on http://localhost:${port}`)
})
