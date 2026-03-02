import { Context, Filter, Paginated, Paginator, PromisedResult } from '@/domain'
import { Report, ReportDAO, ReportType } from '@/domain/Report'
import { ListInput } from '@/infra/contexts/Reports'
import { ReportEntity } from '@/infra/modules/sql/entities/Report/Report.entity'
import { dateToString, stringToDate } from '@/infra/utils'
import { endOfMonth, startOfMonth } from 'date-fns'

export class ListReportsFilteredOrLastPageUseCase {
  private readonly reportDAO: ReportDAO
  constructor(constructor: { reportDAO: ReportDAO }) {
    this.reportDAO = constructor.reportDAO
  }

  async execute(
    ctx: Context,
    input: ListInput,
    paginator: Paginator<Report>,
  ): PromisedResult<Paginated<Report>> {
    let startDate
    let endDate
    let parsedStartDate

    const filter: Filter<ReportEntity> = {
      companyID: input.companyID,
    }

    if (input.startDate) {
      startDate = input.startDate
      endDate = input.startDate
      parsedStartDate = stringToDate(input.startDate)
    }

    if (parsedStartDate && input.type === ReportType.MONTHLY) {
      startDate = dateToString(startOfMonth(parsedStartDate))
      endDate = dateToString(endOfMonth(parsedStartDate))
    }

    if (startDate && endDate) {
      filter.startDate = {
        Between: [stringToDate(startDate), stringToDate(endDate)],
      }
    }

    if (input.type) filter.type = input.type

    if (input.monitoringType) filter.monitoringType = input.monitoringType

    const [errorFiltered, paginatedCompaniesFiltered] =
      await this.reportDAO.fetchMany(ctx, filter, {
        limit: paginator.limit,
        offset: paginator.offset,
        order: { startDate: 'DESC', status: 'DESC' },
      })
    if (errorFiltered) return [errorFiltered]
    return [undefined, paginatedCompaniesFiltered]
  }
}
