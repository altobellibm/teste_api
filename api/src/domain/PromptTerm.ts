import { BaseModel, Context, PromisedResult } from '@/domain'

export enum TermType {
  PUBLICADOR = 'PUBLICADOR',
  VEICULO = 'VEICULO',
  TERMOS_PROPRIETARIOS = 'TERMOS_PROPRIETARIOS',
}

export enum TermCategory {
  POSITIVO = 'POSITIVO',
  NEGATIVO = 'NEGATIVO',
  FAVORAVEL = 'FAVORAVEL',
  DESFAVORAVEL = 'DESFAVORAVEL',
  POSITIVO_FAVORAVEL = 'POSITIVO_FAVORAVEL',
  NEGATIVO_DESFAVORAVEL = 'NEGATIVO_DESFAVORAVEL',
}

export type PromptTerm = {
  companyID: string
  termType: TermType
  term: string
  termCategory: TermCategory
  dataSourceID: number
}

export interface PromptTermDAO {
  saveMany(ctx: Context, terms: BaseModel<PromptTerm>[]): PromisedResult<void>
  fetchByCompanyID(
    ctx: Context,
    companyID: string,
  ): PromisedResult<PromptTerm[]>
  deleteByCompanyAndType(
    ctx: Context,
    companyID: string,
    termType: TermType,
    termCategory?: TermCategory,
    dataSourceID?: number,
  ): PromisedResult<void>
}
