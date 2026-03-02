import { HealthCheck } from '@/domain/HealthCheck'

export class HealthCheckDTO {
  constructor(
    private readonly data: {
      healtcheck: boolean
      marcacheck: boolean
      grupocheck: boolean
      temacheck: boolean
      canalcheck: boolean
      concorrentecheck: boolean
      internocheck: boolean
      makercheck: boolean
      clipadoracheck: boolean
      publicadorcheck: boolean
      promptrulescheck: boolean
      keymessagecheck: boolean
      companyInternalID?: number
    },
  ) {}

  get model(): HealthCheck {
    return new HealthCheck(
      this.data.healtcheck,
      this.data.marcacheck,
      this.data.grupocheck,
      this.data.temacheck,
      this.data.canalcheck,
      this.data.concorrentecheck,
      this.data.internocheck,
      this.data.makercheck,
      this.data.clipadoracheck,
      this.data.publicadorcheck,
      this.data.promptrulescheck,
      this.data.keymessagecheck,
      this.data.companyInternalID,
    )
  }
}
