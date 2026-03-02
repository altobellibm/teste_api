export enum Operator {
  /* regular */
  Equal = 'Equal',
  NotEqual = 'NotEqual',
  MoreThan = 'MoreThan',
  LessThan = 'LessThan',
  In = 'In',
  NotIn = 'NotIn',
  Between = 'Between',
  /* non-regular */
  Like = 'Like',
  ILike = 'ILike',
  IsNull = 'IsNull',
  IsNotNull = 'IsNotNull',
  /* nested */
  And = 'And',
  Or = 'Or',
  Not = 'Not',

  Mod = 'Mod',
  ArrayOverlap = 'ArrayOverlap',
  ArrayNotOverlap = 'ArrayNotOverlap',
}

export type Condition<K> = { [O in Operator]?: OperatorValue<K, O> }

export type OperatorValue<K, O> =
  O extends (
    Operator.Equal | Operator.NotEqual | Operator.MoreThan | Operator.LessThan
  ) ?
    K
  : O extends Operator.Between ? K[]
  : O extends Operator.IsNull | Operator.IsNotNull ? 'true'
  : O extends Operator.Like | Operator.ILike ? string
  : O extends Operator.In | Operator.NotIn ? K[]
  : O extends Operator.Mod ? [number, number]
  : O extends Operator.ArrayOverlap | Operator.ArrayNotOverlap ? K
  : O extends Operator.And | Operator.Or ? Operation<K>[]
  : O extends Operator.Not ? Operation<K>
  : Condition<K>

export type CompositeOperation<T> =
  | {
      [O in Operator.And | Operator.Or]?: Operation<T>[]
    }
  | {
      [O in Operator.Not]?: Operation<T>
    }

export type RegularOperation<T> = {
  [O in
    | Operator.Equal
    | Operator.NotEqual
    | Operator.MoreThan
    | Operator.LessThan
    | Operator.In
    | Operator.NotIn
    | Operator.Between
    | Operator.Like
    | Operator.ILike
    | Operator.IsNull
    | Operator.IsNotNull
    | Operator.Mod
    | Operator.ArrayOverlap
    | Operator.ArrayNotOverlap]?: OperatorValue<T, O>
}

export type XOR<T, U> =
  | (T & Partial<Record<Exclude<keyof U, keyof T>, never>>)
  | (U & Partial<Record<Exclude<keyof T, keyof U>, never>>)

export type Operation<T> = XOR<RegularOperation<T>, CompositeOperation<T>>

/**
 * Para evitar quebra de expectativas, o único valor diferente de undefined
 * aceito por IsNull e IsNotNull é 'true', uma vez que IsNull/IsNotNull: false e IsNull/IsNotNull: true
 * geram o mesmo resultado.
 *
 * PS.: Sempre que as chaves And e Or forem identificadas, todas as outras chaves
 * presentes no mesmo nível serão ignoradas.
 *
 */
export type Filter<T> = {
  [K in keyof T]?: T[K] | Operation<T[K]>
}
