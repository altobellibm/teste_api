import { Context, Paginator } from '@/domain'

import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils'

import { ExportLogsResponse, Paged, UploadResponse } from '@shared/models'

import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  HttpStatus,
  Param,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'

import { Upload } from '@/domain/Upload'
import { performDeepAuthorization } from '@/infra/modules/auth/Auth.guard'
import { getPaginator } from '@/infra/utils/requests'
import { BatchDeleteSpreadsheetsSchema } from './Spreadsheets.schemas'
import { SpreadsheetsService } from './Spreadsheets.service'

export type UploadSpreadsheetRequest = {
  companyClipperID: string
}

@Controller('companies/:companyID/spreadsheets')
export class SpreadsheetsController {
  constructor(private readonly service: SpreadsheetsService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.POST,
    responseCode: HttpStatus.ACCEPTED,
  })
  @UseInterceptors(FileInterceptor('file'))
  async handleUploadSpreadsheet(
    @Param('companyID') companyID: string,
    @RequestContext() ctx: Context,
    @UploadedFile() file: Express.Multer.File,
    @Body() request: UploadSpreadsheetRequest,
  ): Promise<UploadResponse> {
    const correctedFilename = Buffer.from(file.originalname, 'latin1').toString(
      'utf-8',
    )
    file.originalname = correctedFilename

    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const allowedMimeTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ]
    const fileExtension = file.originalname.split('.').pop()?.toLowerCase()

    if (!allowedMimeTypes.includes(file.mimetype) || fileExtension !== 'xlsx') {
      throw new BadRequestException('Apenas arquivos .xlsx são permitidos')
    }

    return this.service.upload(ctx, companyID, request.companyClipperID, file)
  }

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleListSpreadsheets(
    @Param('companyID') companyID: string,
    @RequestContext() ctx: Context,
    @Query('page') page: number = 0,
    @Query('size') size: number = 15,
    @Query('orderBy') orderBy: string = 'createdAt:DESC',
  ): Promise<Paged<UploadResponse>> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const paginator: Paginator<Upload> = getPaginator<Upload>(
      page,
      size,
      orderBy,
    )
    return this.service.listFiles(ctx, companyID, paginator)
  }

  @Endpoint({
    path: ':uploadId/logs',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleDownloadLogs(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('uploadId') uploadID: string,
  ): Promise<ExportLogsResponse> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const url = await this.service.exportLogs(ctx, uploadID)

    return { url }
  }

  @Endpoint({
    path: '/batch',
    method: HttpMethod.DELETE,
    responseCode: HttpStatus.OK,
  })
  async handleBatchDeleteSpreadsheets(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Body() request: { uploadIds: string[] },
  ): Promise<void> {
    const [authError] = performDeepAuthorization(ctx, companyID)
    if (authError) throw new ForbiddenException()

    const validation = BatchDeleteSpreadsheetsSchema.safeParse(request)
    if (!validation.success) {
      throw new BadRequestException(
        validation.error.errors
          .map((e) => `${e.path.join('.')}: ${e.message}`)
          .join(', '),
      )
    }

    return this.service.batchDeleteSpreadsheets(
      ctx,
      companyID,
      validation.data.uploadIds,
    )
  }
}
