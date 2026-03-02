import { Response } from 'express'

import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common'

import { ErrorResponse } from '@shared/models'

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const httpArgumentsHost = host.switchToHttp()
    const response = httpArgumentsHost.getResponse<Response>()

    if (response.headersSent) return

    const errorResponse: ErrorResponse = {
      message: exception.message,
    }
    response.status(exception.getStatus()).json(errorResponse)
  }
}
