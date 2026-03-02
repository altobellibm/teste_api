import { Inject, Injectable } from '@nestjs/common'

import {
  asyncResult,
  emptyResult,
  InvalidInputError,
  PromisedResult,
  ResourceNotFoundError,
} from '@/domain'
import {
  ReportSetting,
  ReportSettingsDAO,
  UpdateInput,
} from '@/domain/ReportSetting'

import { MongoConnector } from '../config'

import { ObjectId } from 'mongodb'
import { toReportSettingModel } from './ReportSetting.schema'

@Injectable()
export class ReportSettingRepository implements ReportSettingsDAO {
  constructor(@Inject() private readonly mongoConnector: MongoConnector) {}

  async fetch(id: string): PromisedResult<ReportSetting> {
    if (id === null || id === 'null')
      return [new InvalidInputError('id do relatório é inválido')]
    const [connError, connection] = await this.mongoConnector.getConnection()
    if (connError) return [connError]
    const collection = connection.collection('reports')
    const [error, document] = await asyncResult(
      collection.findOne({
        _id: new ObjectId(id),
      }),
    )
    if (error) return [error]
    if (!document) return [new ResourceNotFoundError()]
    return [undefined, toReportSettingModel(document)]
  }

  async update(input: UpdateInput): PromisedResult<void> {
    if (!input.removedThemes && !input.spokeperson) {
      return emptyResult
    }

    const [connError, connection] = await this.mongoConnector.getConnection()
    if (connError) return [connError]
    const collection = connection.collection('reports')

    let dataSourceType = 'socialnet'
    if (input.dataSourceType === 'press') {
      dataSourceType = 'newspaper'
    }

    const [error] = await asyncResult(
      collection.updateOne(
        {
          _id: new ObjectId(input.settingID),
          [`${dataSourceType}.${input.monitoringType}`]: {
            $elemMatch: {
              'custom_options.id_screen': input.screenID,
            },
          },
        },
        {
          $set: {
            [`${dataSourceType}.${input.monitoringType}.$[elem].var_param.remove_themes`]:
              input.removedThemes,
            [`${dataSourceType}.${input.monitoringType}.$[elem].var_param.idconstraint`]:
              input.spokeperson,
          },
        },
        {
          arrayFilters: [
            {
              'elem.custom_options.id_screen': input.screenID,
            },
          ],
        },
      ),
    )
    if (error) return [error]
    return emptyResult
  }
}
