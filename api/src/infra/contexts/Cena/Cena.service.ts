import { Context, Errors, ResourceNotFoundError } from '@/domain'
import { ApproachDAO } from '@/domain/Approach'
import { CenaDAO } from '@/domain/Cena'
import { CenaUltraFiltersDAO } from '@/domain/CenaUltraFilters'
import { ChannelDAO } from '@/domain/Channel'
import { CompanyDAO } from '@/domain/Company'
import { DataSourceDAO } from '@/domain/DataSource'
import { InteractionWeightDAO } from '@/domain/InteractionWeight'
import { PolarityDAO } from '@/domain/Polarity'
import { RoleDAO } from '@/domain/Role'
import { Logger } from '@/domain/shared/Logger'
import { InjectionKeys } from '@/infra/modules'
import { TransactionalExecutor } from '@/infra/modules/sql'
import { CreateCenaUseCase } from '@/logic/cena/CreateCena.usecase'
import { GetCenaUseCase } from '@/logic/cena/GetCena.usecase'
import {
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'
import { CreateCenaRequest } from '@shared/models'

@Injectable()
export class CenaService {
  constructor(
    private readonly transactionExecutor: TransactionalExecutor,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
    @Inject(InjectionKeys.DataSourceDAO)
    private readonly dataSourceDAO: DataSourceDAO,
    @Inject(InjectionKeys.CenaDAO)
    private readonly cenaDAO: CenaDAO,
    @Inject(InjectionKeys.CenaUltraFiltersDAO)
    private readonly ultraFiltersDAO: CenaUltraFiltersDAO,
    @Inject(InjectionKeys.InteractionWeightDAO)
    private readonly interactionDAO: InteractionWeightDAO,
    @Inject(InjectionKeys.RoleDAO)
    private readonly roleDAO: RoleDAO,
    @Inject(InjectionKeys.ChannelDAO)
    private readonly channelDAO: ChannelDAO,
    @Inject(InjectionKeys.ApproachDAO)
    private readonly approachDAO: ApproachDAO,
    @Inject(InjectionKeys.PolarityDAO)
    private readonly polarityDAO: PolarityDAO,
  ) {}

  async create(ctx: Context, request: CreateCenaRequest): Promise<void> {
    return this.transactionExecutor.exec(
      ctx,
      async (txCtx: Context): Promise<void> => {
        const useCase = new CreateCenaUseCase(
          this.companyDAO,
          this.dataSourceDAO,
          this.cenaDAO,
          this.ultraFiltersDAO,
          this.interactionDAO,
          this.roleDAO,
          this.channelDAO,
          this.approachDAO,
          this.polarityDAO,
        )

        const [error] = await useCase.execute(txCtx, {
          ...request,
        })

        if (error) {
          this.logger.error(
            txCtx,
            'ocorreu um erro ao salvar as configurações do ICENA',
            error,
          )

          if (Errors.matchError(error, ResourceNotFoundError)) {
            throw new NotFoundException()
          }

          throw new InternalServerErrorException()
        }
      },
    )
  }

  async getCena(ctx: Context) {
    return this.transactionExecutor.exec(ctx, async (txCtx: Context) => {
      const useCase = new GetCenaUseCase(
        this.roleDAO,
        this.approachDAO,
        this.interactionDAO,
        this.ultraFiltersDAO,
        this.polarityDAO,
        this.cenaDAO,
        this.channelDAO,
      )

      const [error, result] = await useCase.execute(txCtx)

      if (error) {
        this.logger.error(
          txCtx,
          'ocorreu um erro ao salvar as configurações do ICENA',
          error,
        )

        if (Errors.matchError(error, ResourceNotFoundError)) {
          throw new NotFoundException()
        }

        throw new InternalServerErrorException()
      }

      return result
    })
  }
}
