import { Injectable } from '@nestjs/common'

import { Context, Result } from '@/domain'
import { Logger } from '@/domain/shared/Logger'

type Caller = {
  fln: string
  ffc: string
  lnn: string
}

@Injectable()
export class ConsoleLogger implements Logger {
  public info(ctx: Context, message: string): void {
    console.log(
      JSON.stringify({ rqi: ctx.id, ...this.getCaller(), msg: message }),
    )
  }

  public error(
    ctx: Context,
    message: string,
    error?: string | Error | Result<any>,
  ): void {
    const content: Caller & { rqi: string; msg: string; err?: string } = {
      rqi: ctx.id,
      ...this.getCaller(),
      msg: message,
    }
    if (error) {
      if (typeof error === 'string') content.err = error as string
      else if (error instanceof Error) content.err = (error as Error).message
      else content.err = (error as Result<any>).errorMessage
    }
    console.error(JSON.stringify(content))
  }

  private getCaller(): Caller {
    const stack = new Error().stack
    const stackLines = stack?.split('\n')
    const callerLine = stackLines ? stackLines[3] : ''

    const matchResult = callerLine.match(/at (.*) \((.*):(\d+):\d+\)/)
    if (!matchResult) return {} as Caller

    const [, method, file, lineNumber] = matchResult
    const fileName = file.split(/[\\/]/).pop() ?? ''
    const [, functionName] = method.split('.')
    return { fln: fileName, ffc: functionName, lnn: lineNumber }
  }
}
