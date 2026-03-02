import { Injectable } from '@nestjs/common'
import { Paginator } from '@/domain'
import { Mention } from '@/domain/Mentions'

@Injectable()
export class MentionSorter {
  sort(mentions: Mention[], paginator?: Paginator<Mention>): void {
    if (!paginator?.order || Object.keys(paginator.order).length !== 1) return

    const mainField = Object.keys(paginator.order)[0] as keyof Mention
    const direction = paginator.order[mainField]
    const grouped = new Map<string, Mention[]>()

    for (const mention of mentions) {
      let key = mention[mainField]
      if (key instanceof Date) key = key.toISOString()
      grouped.set(key as string, [
        ...(grouped.get(key as string) ?? []),
        mention,
      ])
    }

    const orderFactor = direction === 'DESC' ? -1 : 1
    const sortedKeys = Array.from(grouped.keys()).sort((a, b) =>
      a < b ? orderFactor
      : a > b ? -orderFactor
      : 0,
    )

    const sortedMentions: Mention[] = []
    for (const key of sortedKeys) {
      const group = grouped.get(key)!
      if (group.length > 1) {
        group.sort((a, b) =>
          (a.publisher || '').localeCompare(b.publisher || '', 'pt', {
            sensitivity: 'base',
          }),
        )
      }
      sortedMentions.push(...group)
    }

    mentions.splice(0, mentions.length, ...sortedMentions)
  }
}
