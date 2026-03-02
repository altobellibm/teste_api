import { ReportMonitoringType, ReportType } from '@/domain/Report'

export type ReportRequestedMessage = {
  id: string
  companyInternalID: number
  type: ReportType
  monitoringType: ReportMonitoringType
  startDate: Date
}
