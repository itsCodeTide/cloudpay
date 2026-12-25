import { v3 as uuidv3 } from 'uuid'

export const CLOUDPAY_CLERK_UUID_NAMESPACE = 'a5c2f54a-1c85-4f4a-8d39-9bf52e449d12'

export function clerkUserIdToUuid(clerkUserId: string) {
  return uuidv3(clerkUserId, CLOUDPAY_CLERK_UUID_NAMESPACE)
}
