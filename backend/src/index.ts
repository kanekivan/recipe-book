import { createApp } from './app.js'
import { loadConfig } from './config.js'
import { createAuthVerifierClient, createUserClient } from './supabase.js'
import type { RecipeInsertClientLike } from './app.js'

const config = loadConfig()
const authClient = createAuthVerifierClient(config)

const app = createApp({
  frontendOrigin: config.frontendOrigin,
  verifyToken: async (token) => {
    const { data, error } = await authClient.auth.getUser(token)
    if (error || !data.user) {
      return {
        error: {
          status: error?.status,
          name: error?.name,
        },
      }
    }
    return { userId: data.user.id }
  },
  createUserClient: (token) =>
    createUserClient(config, token) as unknown as RecipeInsertClientLike,
})

app.listen(config.port, config.host, () => {
  console.log(`API is listening on ${config.host}:${config.port}`)
})
