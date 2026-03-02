import { Context, PromisedResult } from '@/domain'

export enum QuoteType {
  PROGRAMAS_E_INICIATIVAS = 'PROGRAMAS E INICIATIVAS',
  CAMPANHAS_PUBLICITARIAS = 'CAMPANHAS PUBLICITARIAS',
  SLOGANS = 'SLOGANS',
  APELIDOS_E_NOMES_COMUNS = 'APELIDOS E NOMES COMUNS',
  PRODUTOS = 'PRODUTOS',
}

export type Quote = {
  companyId: string
  type: QuoteType
  tags: string
}

export interface QuoteDAO {
  save(ctx: Context, model: Quote): PromisedResult<Quote>
  fetchByCompanyId(ctx: Context, companyId: string): PromisedResult<Quote[]>
  update(
    ctx: Context,
    companyId: string,
    type: QuoteType,
    tags: string,
  ): PromisedResult<Quote>
  delete(ctx: Context, companyId: string, type: QuoteType): PromisedResult<void>
  deleteByCompanyId(ctx: Context, companyId: string): PromisedResult<void>
}
