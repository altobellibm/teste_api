import { CompanyCounts } from '@/domain/Company'

export class CompanyCountsDTO {
  static model(input: any): CompanyCounts {
    return {
      brands: input.brands,
      themeGroups: input.theme_groups,
      themes: input.themes,
      channels: input.channels,
      spokespeople: input.spokespeople,
      publishers: input.publishers,
      clippers: input.clippers,
      makers: input.makers,
      competitors: input.competitors,
      prompts: input.prompts,
      keyMessageCounts: input.key_message_counts,
    }
  }
}
