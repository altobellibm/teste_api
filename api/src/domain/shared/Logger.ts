import { Context, Result } from '.'

type Err = string | Error | Result<any>

export interface Logger {
  info(ctx: Context, mes: string): void
  error(ctx: Context, mes: string, err?: Err): void
}
