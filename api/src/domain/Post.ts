import { Context, PromisedResult } from './shared'

export type Post = {
  id: string
  companyInternalID: number
  polarityInternalID: number
  roleInternalID: number
  approachInternalID: number
}

export type PostTheme = {
  postID: string
  companyInternalID: number
  themeInternalID: number
  brandInternalID: number
}

export type UpdatePostInput = {
  id: string
  companyInternalID: number
  polarityInternalID?: number
  roleInternalID?: number
  approachInternalID?: number
}

export interface PostDAO {
  update(ctx: Context, input: UpdatePostInput): PromisedResult<void>
  delete(
    ctx: Context,
    companyInternalID: number,
    postID: string,
  ): PromisedResult<void>
}

export type UpdatePostThemeInput = {
  postID: string
  companyInternalID: number
  themeInternalID?: number
  brandInternalID?: number
  oldThemeInternalID?: number
}

export type CreatePostThemeInput = {
  postID: string
  companyInternalID: number
  themeInternalID: number
  brandInternalID: number
}

export type DeletePostThemeInput = {
  postID: string
  companyInternalID: number
  themeInternalID: number
  brandInternalID: number
}
export interface PostThemeDAO {
  create(ctx: Context, input: CreatePostThemeInput): PromisedResult<void>
  update(ctx: Context, input: UpdatePostThemeInput): PromisedResult<void>
  delete(ctx: Context, input: DeletePostThemeInput): PromisedResult<void>
}
