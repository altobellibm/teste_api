import { Context } from './Context'
import { PromisedResult } from './Result'

export type LambdaInvokeInput = {
  functionName: string
  payload: Buffer
}

export interface LambdaProvider {
  invoke(ctx: Context, input: LambdaInvokeInput): PromisedResult<Buffer>
}
