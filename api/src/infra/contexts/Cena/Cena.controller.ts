import {
  BadRequestException,
  Body,
  Controller,
  HttpStatus,
} from '@nestjs/common'
import { CenaService } from './Cena.service'
import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils'
import { Context } from '@/domain'
import { CreateCenaRequest } from '@shared/models'
import { CreateCenaSchema } from './Cena.schemas'
import { Cena } from '@/domain/Cena'

@Controller('cena')
export class CenaController {
  constructor(private readonly cenaService: CenaService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.CREATED,
  })
  async handleCreate(
    @RequestContext() ctx: Context,
    @Body() request: CreateCenaRequest,
  ): Promise<void> {
    const validation = CreateCenaSchema.safeParse(request)
    if (validation.error) throw new BadRequestException()

    return this.cenaService.create(ctx, validation.data)
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleGet(@RequestContext() ctx: Context): Promise<Cena> {
    return this.cenaService.getCena(ctx)
  }
}
