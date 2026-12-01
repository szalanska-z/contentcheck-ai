import { randomBytes } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { expect, onTestFinished, test } from 'vitest'
import { authOptions } from '../../server/auth/options'
import * as schema from '../../server/db/auth-schema'

test('creates a secure session immediately when production signup without email is enabled', async () => {
  const client = new PGlite()
  onTestFinished(() => client.close())
  const db = drizzle(client)
  await migrate(db, { migrationsFolder: './drizzle' })
  const baseURL = 'https://contentcheck.example.test'
  const auth = betterAuth({
    ...authOptions(true, undefined, true),
    baseURL,
    secret: randomBytes(32).toString('hex'),
    database: drizzleAdapter(db, { provider: 'pg', schema, transaction: true }),
  })

  const credentials = { email: 'portfolio@example.test', password: 'portfolio-test-password' }
  async function post(path: string, body: object) {
    return auth.handler(new Request(baseURL + '/api/auth/' + path, {
      method: 'POST',
      headers: { origin: baseURL, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }))
  }

  const signup = await post('sign-up/email', { ...credentials, name: 'Portfolio' })
  expect(signup.status).toBe(200)
  const cookie = signup.headers.getSetCookie().find(value => value.startsWith('__Secure-better-auth.session_token='))
  expect(cookie).toBeDefined()
  const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie!.split(';')[0]! }) })
  expect(session?.user).toMatchObject({ email: credentials.email, emailVerified: false })
  expect((await post('sign-in/email', credentials)).status).toBe(200)
})
