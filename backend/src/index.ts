import { createApp } from './app.js'

const port = Number(process.env.PORT ?? 3000)
const frontendOrigin = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'

const app = createApp(frontendOrigin)

app.listen(port, () => {
  console.log(`API: http://localhost:${port}`)
})
