import { Context } from '@/domain'
import { UserRole } from '@/domain/User'
import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils'
import {
  BadRequestException,
  Body,
  Controller,
  HttpStatus,
  Param,
} from '@nestjs/common'
import {
  CreateUserRequest,
  Paged,
  UserData,
  UserDetailResponse,
} from '@shared/models'
import { CreateUserSchema, UpdateUserSchema } from './Users.schema'
import { UsersService } from './Users.service'

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
    requiredRoles: [UserRole.Admin],
  })
  async handleList(@RequestContext() ctx: Context): Promise<Paged<UserData>> {
    return this.usersService.list(ctx)
  }

  @Endpoint({
    path: '/:id',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
    requiredRoles: [UserRole.Admin],
  })
  async handleGetDetail(
    @RequestContext() ctx: Context,
    @Param('id') id: string,
  ): Promise<UserDetailResponse> {
    return this.usersService.fetchDetails(ctx, id)
  }

  @Endpoint({
    path: '/:id',
    method: HttpMethod.PUT,
    responseCode: HttpStatus.OK,
    requiredRoles: [UserRole.Admin, UserRole.Leadership],
  })
  async handleUpdateMention(
    @RequestContext() ctx: Context,
    @Param('id') id: string,
    @Body() request: CreateUserRequest,
  ): Promise<UserData> {
    const validation = UpdateUserSchema.safeParse(request)
    if (validation.error) throw new BadRequestException('requisição inválida!')
    return this.usersService.update(ctx, id, request)
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
    requiredRoles: [UserRole.Admin],
  })
  async handleCreate(
    @RequestContext() ctx: Context,
    @Body() request: CreateUserRequest,
  ): Promise<UserData> {
    const validation = CreateUserSchema.safeParse(request)
    if (validation.error) throw new BadRequestException()

    return this.usersService.create(ctx, validation.data)
  }
}
