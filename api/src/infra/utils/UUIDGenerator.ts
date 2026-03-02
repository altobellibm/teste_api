import crypto from 'crypto'
import { v4 } from 'uuid'

import { Injectable } from '@nestjs/common'

import { IDGenerator } from '@/logic/shared'

@Injectable()
export class UUIDGenerator implements IDGenerator {
  /**
   * Create a deterministic uuid based on inputs
   * If no input is provided, a new v4 is generated
   */
  deterministic(...fields: any[]): string {
    // Double check on both array and array length (Just in case!);
    if (!fields || !fields.length) {
      // Return a v4 uuid instead
      return v4()
    }
    const hash = crypto.createHash('sha1')
    fields.forEach((field) => {
      hash.update(field ? String(field) : '')
    })

    const uuidBuffer = Buffer.from(hash.digest('binary'), 'binary')
    // Set version 5 (SHA-1 based) and the variant of RFC4122
    uuidBuffer[6] = (uuidBuffer[6] & 0x0f) | 0x50
    uuidBuffer[8] = (uuidBuffer[8] & 0x3f) | 0x80
    const uuid = uuidBuffer.toString('hex').toLowerCase()
    return `${uuid.slice(0, 8)}-${uuid.slice(8, 12)}-${uuid.slice(12, 16)}-${uuid.slice(16, 20)}-${uuid.slice(20, 32)}`
  }
}
