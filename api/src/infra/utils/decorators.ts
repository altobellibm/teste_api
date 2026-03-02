import { Request } from 'express'

import {
  BadRequestException,
  Delete,
  ExecutionContext,
  Get,
  Head,
  HttpCode,
  Patch,
  Post,
  Put,
  applyDecorators,
  createParamDecorator,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'

import { Context, Order, Paginator, Res } from '@/domain'
import { UserRole } from '@/domain/User'

import { UUIDGenerator } from './UUIDGenerator'

export enum HttpMethod {
  GET = 'GET',
  POST = 'POST',
  PUT = 'PUT',
  DELETE = 'DELETE',
  PATCH = 'PATCH',
  HEAD = 'HEAD',
}

export interface ExtendedRequest extends Request {
  ctx: Context
}

interface SecuredOptions {
  requiredRoles?: UserRole[]
}

export const Secured = Reflector.createDecorator<SecuredOptions>()

interface EndpointOptions {
  method: HttpMethod
  path: string
  responseCode: number
  isPublic?: boolean
  requiredRoles?: UserRole[]
}

export const Endpoint = ({
  method,
  path,
  responseCode,
  isPublic = false,
  requiredRoles,
}: EndpointOptions) => {
  const decorators: MethodDecorator[] = []

  switch (method) {
    case 'GET':
      decorators.push(Get(path))
      break
    case 'POST':
      decorators.push(Post(path))
      break
    case 'PUT':
      decorators.push(Put(path))
      break
    case 'DELETE':
      decorators.push(Delete(path))
      break
    case 'PATCH':
      decorators.push(Patch(path))
      break
    case 'HEAD':
      decorators.push(Head(path))
      break
    default:
      throw new Error(`Unsupported HTTP method: ${method}`)
  }

  decorators.push(HttpCode(responseCode))

  if (!isPublic) {
    decorators.push(Secured({ requiredRoles }))
  }

  return applyDecorators(...decorators)
}

export const RequestContext = createParamDecorator(
  (data: unknown, execCtx: ExecutionContext): Context => {
    const request = execCtx.switchToHttp().getRequest<ExtendedRequest>()
    let ctx: Context | undefined = request.ctx
    if (!ctx) {
      /* Se não existir contexto, cria um novo e injeta na requisição (para evitar quebrar a aplicação ) */
      ctx = new Context(new UUIDGenerator().deterministic())
      request.ctx = ctx
    }
    return ctx
  },
)

export const GetPaginator = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): Paginator<any> => {
    const request: Request = ctx.switchToHttp().getRequest<Request>()

    const defaultReturn = { limit: 10, offset: 0 }

    const sizeParam = request.query['size'] as string | string[] | undefined
    if (!sizeParam) return defaultReturn

    const pageParam = request.query['page'] as string | string[] | undefined
    if (!pageParam) return defaultReturn

    const orderParam = request.query['order'] as string | string[] | undefined
    if (!orderParam) return defaultReturn

    const size: number = getParamValue(sizeParam)
    let page: number = getParamValue(pageParam)
    if (page > 0) page -= 1

    const [error, order] = getOrderByParam<any>(orderParam)
    if (error) throw new BadRequestException(error.message)

    return {
      limit: size,
      offset: page * size,
      order,
    } as Paginator<any>
  },
)

function getParamValue(param: string | string[]): number {
  if (typeof param === 'string') {
    const parsedValue = Number(param.trim())
    return parsedValue > 0 ? parsedValue : 0
  }
  return Number(param.pop()?.trim() ?? '0')
}

function getOrderByParam<T>(param: string | string[] | object): Res<Order<T>> {
  if (typeof param === 'string') {
    const [error, parsedValue] = parseOrderByParam(param)
    if (error) return [error]
    return [undefined, parsedValue as Order<any>]
  }

  if (Array.isArray(param)) {
    const parsedOrders: Order<any> = {}
    for (const p of param) {
      const [error, parsedValue] = parseOrderByParam(p)
      if (error) return [error]
      Object.assign(parsedOrders, parsedValue)
    }
    return [undefined, parsedOrders]
  }

  if (typeof param === 'object') {
    const parsedOrders: Order<any> = {}
    const entries = Object.entries(param)
      ?.map(([key, value]) => ({
        key,
        value,
      }))
      .filter((e) => e && e.key && e.value)
    for (const p of entries) {
      const [error, parsedValue] = parseOrderByParam(`${p.key}:${p.value}`)
      if (error) return [error]
      Object.assign(parsedOrders, parsedValue)
    }
    return [undefined, parsedOrders]
  }

  return [new Error(`valor de ordenação inválido`)]
}

function parseOrderByParam(orderParam: string): Res<{ [key: string]: string }> {
  const [field, direction] = orderParam.split(':')
  if (
    !field ||
    !direction ||
    !['ASC', 'DESC'].includes(direction.toUpperCase())
  ) {
    return [new Error(`valor de ordenação inválido: ${direction}`)]
  }
  return [undefined, { [field]: direction.toUpperCase() as 'ASC' | 'DESC' }]
}
