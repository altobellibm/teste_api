import {
  BaseModel,
  Context,
  emptyResult,
  PromisedResult,
  ResourceNotFoundError,
} from '@/domain'
import { IDGenerator, InvalidInputError } from '../shared'
import { CompanyDAO } from '@/domain/Company'
import { CompanyClipper, CompanyClipperDAO } from '@/domain/CompanyClipper'
import { PublisherDAO } from '@/domain/Publisher'
import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'
import { Errors } from '@shared/errors'
import { CreatePublisherUseCase } from '../CreatePublisher.usecase'
import { parseErrorType } from '@/infra/modules/sql'
import { Clipper, ClipperDAO } from '@/domain/Clipper'

type UseCaseInput = {
  companyID: string
  clipperID: string
  acronym?: string
  apiKey?: string
  url?: string
  monitorAssociatedThemes?: boolean
}

enum DataSource {
  REDES = 1,
  IMPRENSA = 2,
}

export class CreateCompanyClipperUseCase {
  constructor(
    private readonly idGenerator: IDGenerator,
    private readonly companyDAO: CompanyDAO,
    private readonly companyClipperDAO: CompanyClipperDAO,
    private readonly publisherDAO: PublisherDAO,
    private readonly clipperDAO: ClipperDAO,
  ) {}

  async execute(ctx: Context, input: UseCaseInput): PromisedResult<void> {
    const {
      companyID,
      clipperID,
      acronym,
      apiKey,
      url,
      monitorAssociatedThemes,
    } = input

    const id = this.idGenerator.deterministic(
      companyID,
      clipperID,
      acronym,
      apiKey,
      url,
    )

    await this.validateClipper(ctx, companyID, clipperID)
    const company = await this.validateCompany(ctx, companyID)

    const [fetchErrorClipper, clipper] = await this.clipperDAO.fetchOne(ctx, {
      id: clipperID,
    })
    if (fetchErrorClipper) throw new InternalServerErrorException()
    await this.validatePublisher(ctx, company.internalID, clipper)
    const [error] = await this.createClipper(ctx, {
      id,
      companyID,
      clipperID,
      acronym,
      apiKey,
      url,
      monitorAssociatedThemes,
    })
    if (error) return [error]
    return emptyResult
  }

  private async validateClipper(
    ctx: Context,
    companyID: string,
    clipperID: string,
  ) {
    const [error, existingClipper] = await this.companyClipperDAO.fetchOne(
      ctx,
      {
        clipperID,
        companyID,
      },
    )

    if (error) {
      if (Errors.matchError(error, InvalidInputError)) {
        throw new BadRequestException()
      }
      if (!Errors.matchError(error, ResourceNotFoundError)) {
        throw new InternalServerErrorException()
      }
    }

    if (existingClipper) {
      throw new ConflictException('Clipadora já cadastrada')
    }
  }

  private async validateCompany(ctx: Context, companyID: string) {
    const [error, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })

    if (error) {
      if (Errors.matchError(error, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    return company
  }

  private async validatePublisher(
    ctx: Context,
    companyInternalID: number,
    clipper: Clipper,
  ) {
    if (clipper.dataSource.id !== DataSource.IMPRENSA) return
    const [error, publisher] = await this.publisherDAO.fetchOne(ctx, {
      type: 'DEFAULT',
      companyInternalID,
    })

    if (error && !Errors.matchError(error, ResourceNotFoundError)) {
      throw new InternalServerErrorException()
    }

    if (!publisher) {
      const useCase = new CreatePublisherUseCase(
        this.idGenerator,
        this.publisherDAO,
      )
      const [createError] = await useCase.execute(ctx, {
        companyInternalID,
        name: 'DEFAULT',
        weight: 0,
      })

      if (createError) throw new InternalServerErrorException()
    }
  }

  private async createClipper(
    ctx: Context,
    data: {
      id: string
      companyID: string
      clipperID: string
      acronym?: string
      apiKey?: string
      url?: string
      monitorAssociatedThemes?: boolean
    },
  ) {
    const clipperData = {
      id: data.id,
      companyID: data.companyID,
      clipperID: data.clipperID,
      acronym: data.acronym,
      apiKey: data.apiKey,
      url: data.url,
      brandMonitoringOnly: data.monitorAssociatedThemes,
    } as BaseModel<CompanyClipper>

    const [saveError] = await this.companyClipperDAO.save(ctx, clipperData)
    if (saveError) return [parseErrorType(saveError)]
    return emptyResult
  }
}
