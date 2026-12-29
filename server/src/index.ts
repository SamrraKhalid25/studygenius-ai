import 'dotenv/config'
import { createApp } from './app.js'

const port = Number(process.env.PORT || 5001)

createApp().listen(port, () => {
  console.log(`StudyGenius AI API listening on http://localhost:${port}`)
})
