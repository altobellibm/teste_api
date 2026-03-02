export type BaseModel<T> = Omit<
  T,
  'internalID' | 'company' | 'systemLogo' | 'reportLogo' // TODO: Remove this later
>
export type Paginated<T> = [number, T[]]
