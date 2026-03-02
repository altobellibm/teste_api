import { Controller, HttpStatus, Param } from '@nestjs/common'
import { Context } from '@/domain'
import { JustificationsService } from './Justifications.service'
import { Endpoint, HttpMethod, RequestContext } from '@/infra/utils'
import { Justification } from '@/domain/Justification'

@Controller('companies/:companyID/mentions/:postID/justifications')
export class JustificationsController {
  constructor(private readonly justificationsService: JustificationsService) {}

  @Endpoint({
    path: '/',
    method: HttpMethod.GET,
    responseCode: HttpStatus.OK,
  })
  async getJustifications(
    @RequestContext() ctx: Context,
    @Param('companyID') companyID: string,
    @Param('postID') postID: string,
  ): Promise<Justification[]> {
    const [error, justifications] =
      await this.justificationsService.getJustificationsByPostID(ctx, {
        companyID,
        postID,
      })

    if (error) throw error

    return justifications
  }
}
