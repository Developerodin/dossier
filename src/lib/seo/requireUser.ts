import { headers as nextHeaders } from 'next/headers'
import { getPayload } from 'payload'
import config from '@payload-config'

export const requireUser = async () => {
  const payload = await getPayload({ config })
  const requestHeaders = await nextHeaders()
  const { user } = await payload.auth({ headers: requestHeaders })
  if (!user) {
    return { payload, user: null as null }
  }
  return { payload, user }
}
