import { Context } from './Context'
import { PromisedResult } from './Result'

export type StgAddInput = {
  container: string
  companyID: string
  fileID: string
  fileName: string
  fileContent: Buffer
  mime: string
  size: number
}

export type StgGetUrlInput = {
  container: string
  key: string
  expires: string
}

export interface StorageProvider {
  add(ctx: Context, input: StgAddInput): PromisedResult<void>
  get(ctx: Context, url: string): PromisedResult<Buffer>
  getURL(ctx: Context, input: StgGetUrlInput): PromisedResult<string>
  deleteMany(ctx: Context, urls: string[]): PromisedResult<void>
}
