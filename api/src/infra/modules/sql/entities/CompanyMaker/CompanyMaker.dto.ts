export class CompanyMakerDTO {
  public readonly collectionID: string
  public readonly tier: string
  public readonly monitoringType: string
  public readonly dataSourceType: string

  constructor(input: any) {
    this.collectionID = input.collectionid
    this.tier = input.tier
    this.monitoringType = input.mtype
    this.dataSourceType = input.msource
  }
}
