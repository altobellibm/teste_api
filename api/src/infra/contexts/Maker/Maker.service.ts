import { DataSource } from 'typeorm'

import {
  BadRequestException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'

import { CreateMakerRequest, MakerResponse, MakerStatus } from '@shared/models'

import { InjectionKeys } from '@/infra/modules'
import { runInTransaction } from '@/infra/modules/sql'

import { CreateMakerUseCase } from '@/logic/CreateMaker.usecase'

import { Context, LambdaProvider, PromisedResult } from '@/domain'
import { CompanyDAO } from '@/domain/Company'
import { CompanyMakerDAO } from '@/domain/CompanyMaker'
import { Logger } from '@/domain/shared/Logger'

@Injectable()
export class MakerService {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.CompanyMakerDAO)
    private readonly companyMakerDAO: CompanyMakerDAO,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
    @Inject(InjectionKeys.LambdaProvider)
    private readonly lambdaProvider: LambdaProvider,
  ) {}

  async create(
    ctx: Context,
    request: CreateMakerRequest,
  ): PromisedResult<MakerStatus> {
    const result = await runInTransaction<MakerStatus>(
      ctx,
      this.dataSource,
      async (txCtx: Context): Promise<MakerStatus> => {
        const useCase = new CreateMakerUseCase({
          companyMakerDAO: this.companyMakerDAO,
          companyDAO: this.companyDAO,
          lambdaProvider: this.lambdaProvider,
        })
        const [error, makerStatus] = await useCase.execute(txCtx, {
          ...request,
        })
        if (error) throw new BadRequestException()
        return makerStatus
      },
    )
    return [undefined, result]
  }

  async checkEnable(ctx: Context, companyID: string): Promise<MakerStatus> {
    const [error, makerStatus] = await this.companyMakerDAO.shouldEnableCompany(
      ctx,
      companyID,
    )

    if (error)
      throw new InternalServerErrorException(
        'Ocorreu um erro ao verificar se a empresa está habilitada',
      )

    return makerStatus
  }

  async list(ctx: Context, companyID: string): Promise<MakerResponse[]> {
    const companyResult = await this.companyDAO.find(ctx, companyID)
    if (companyResult.isErrored) {
      this.logger.error(
        ctx,
        `ocorreu um erro ao buscar a empresa ${companyID}`,
        companyResult,
      )
      throw new InternalServerErrorException(
        `Ocorreu um erro ao buscar a empresa ${companyID}`,
      )
    }

    if (!companyResult.hasValue) {
      throw new NotFoundException('Empresa não existe')
    }

    const [error, makers] = await this.companyMakerDAO.fetchMany(ctx, companyID)
    if (error) {
      this.logger.error(
        ctx,
        `ocorreu um erro ao listar as marcas da empresa ${companyID}`,
        error,
      )
      throw new InternalServerErrorException('Ocorreu um erro ao as marcas')
    }

    return makers.map(
      (maker: any): MakerResponse => ({
        collectionID: maker.collectionID,
        tier: maker.tier,
        monitoringType: maker.monitoringType === 'DIARIO' ? 'daily' : 'monthly',
        dataSourceType:
          maker.dataSourceType === 'REDES' ? 'socialNetwork' : 'press',
      }),
    )
  }
}
