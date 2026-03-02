import { Context, PromisedResult } from './shared'

export class HealthCheck {
  constructor(
    public readonly isHealthy: boolean,
    public readonly isBrandsChecked: boolean,
    public readonly isGroupsChecked: boolean,
    public readonly isThemesChecked: boolean,
    public readonly isChannelsChecked: boolean,
    public readonly isCompetitorsChecked: boolean,
    public readonly isInternalChecked: boolean,
    public readonly isMakerChecked: boolean,
    public readonly isClipperChecked: boolean,
    public readonly isPublisherChecked: boolean,
    public readonly isPromptChecked: boolean,
    public readonly isKeyMessagesChecked: boolean,
    public readonly companyInternalID?: number,
  ) {}
}

export interface HealthCheckDAO {
  fetch(ctx: Context, companyInternalID: number): PromisedResult<HealthCheck>
  fetchBatch(
    ctx: Context,
    companiesInternalIDs: number[],
  ): PromisedResult<HealthCheck[]>
}
