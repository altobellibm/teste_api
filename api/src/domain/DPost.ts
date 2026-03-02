import { ExtendedSearchableDAO } from './common'
import { Context, Res } from './shared'

export type DPost = {
  id: string
  companyInternalID: number
  title: string
  content: string
  polarityInternalID: number
  platformID: string
  languageID: number
  link: string
  nick: string
  name: string
  genderID: number
}

export interface ProfileSearchInput {
  companyInternalID: number
  name?: string
  size?: number
}

export interface ProfileSearchResult {
  text: string
  value: string
}

export interface DPostDAO
  extends ExtendedSearchableDAO<{ text: string; value: string }> {
  searchProfilesMultipleCompanies(
    ctx: Context,
    companyInternalIDs: number[],
    search?: string,
    size?: number,
  ): Promise<Res<{ text: string; value: string }[]>>
}
