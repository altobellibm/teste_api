import { Response } from 'express'

import { Controller, HttpStatus, Param, Query, Res } from '@nestjs/common'

import { FilesService } from '@/infra/contexts/Files/Files.service'
import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils'

import { Context, Paginator } from '@/domain'
import { Blob } from '@/domain/BlobContent'

@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Endpoint({
    path: '/batch',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleLoadFiles(
    @RequestContext() ctx: Context,
    @Query('ids') idsQuery: string,
    @Res() response: Response,
  ): Promise<void> {
    if (!idsQuery || idsQuery.trim().length === 0) {
      response.status(200).send([])
      return
    }
    const ids = idsQuery.split(',').map((id) => id.trim())
    const uniqueIDs = Array.from(new Set(ids))

    const paginator: Paginator<Blob> = {
      limit: uniqueIDs.length,
      offset: 0,
    }
    const blobs = await this.filesService.findMany(ctx, uniqueIDs, paginator)
    const files = blobs.map((blob) => ({
      id: blob.id,
      mime: blob.mime,
      content: blob.content.toString('base64'),
    }))

    response.status(200).send(files)
  }

  @Endpoint({
    path: '/:id',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async handleLoadFile(
    @RequestContext() ctx: Context,
    @Param('id') id: string,
    @Res() response: Response,
  ) {
    if (!id || ['undefined', 'null'].includes(id.toLowerCase())) {
      /* Workaround: forma de evitar quebrar o FE */
      response.status(200).send()
      return
    }
    const loadFileOutput = await this.filesService.find(ctx, id)

    if (!loadFileOutput) {
      return response.status(HttpStatus.NO_CONTENT).send()
    }

    response.setHeader('Content-type', loadFileOutput.mime)
    response.send(loadFileOutput.content)
  }

  @Endpoint({
    path: '/:id',
    method: HttpMethod.DELETE,
    responseCode: HttpStatus.NO_CONTENT,
  })
  async handleDeleteFile(
    @RequestContext() ctx: Context,
    @Param('id') id: string,
  ): Promise<void> {
    return this.filesService.delete(ctx, id)
  }
}
