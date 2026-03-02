import { UserRole } from '@/domain/User'
import { UUIDGenerator } from '@/infra/utils'

const uuidV5Regex: RegExp =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-5[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/

const uuidV4Regex: RegExp =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/i

describe('KeyGenerator', () => {
  const keyGenerator = new UUIDGenerator()

  it('Should return a valid uuid v5 no matter the input size', async () => {
    const examples: any[] = ['e']
    const firstUUID = keyGenerator.deterministic(...examples)
    expect(firstUUID.length).toEqual(36)
    expect(uuidV5Regex.test(firstUUID)).toBeTruthy()
  })

  it('Should return a valid uuid v4 if input is not provided', async () => {
    const firstUUID = keyGenerator.deterministic()
    expect(firstUUID.length).toEqual(36)
    expect(uuidV4Regex.test(firstUUID)).toBeTruthy()
  })

  it('Should return the uuid in a deterministic way', async () => {
    const examples: any[] = ['example1', 1, 20.45, true, UserRole.Admin]
    const firstUUID = keyGenerator.deterministic(...examples)

    for (let i = 0; i < 25; i++) {
      const result = keyGenerator.deterministic(...examples)
      expect(result).toEqual(firstUUID)
    }
  })

  it('Should return a different uuid if at least one key change', async () => {
    const firstInput: any[] = ['example1', 1, 20.45, true, UserRole.Admin]
    const firstUUID = keyGenerator.deterministic(...firstInput)

    const secondInput: any[] = ['example1', 1, 20.42, true, UserRole.Admin]
    const secondUUID = keyGenerator.deterministic(...secondInput)

    expect(secondUUID).not.toEqual(firstUUID)
  })
})
