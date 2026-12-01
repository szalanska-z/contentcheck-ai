import { getEmailSettings } from '../auth/email'
import { getRegistrationSettings } from '../auth/options'

export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const emailEnabled = !import.meta.dev && Boolean(getEmailSettings())
  const { registrationAvailable } = getRegistrationSettings(
    !import.meta.dev, emailEnabled, process.env.AUTH_ALLOW_UNVERIFIED_SIGNUP === 'true',
  )
  return { registrationAvailable, emailEnabled }
})
