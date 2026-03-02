import { Context, ResourceNotFoundError } from '@/domain'
import { ApproachDAO } from '@/domain/Approach'
import { AuditHistoryDAO } from '@/domain/AuditHistory'
import { CompanyDAO } from '@/domain/Company'
import { RoleDAO } from '@/domain/Role'
import { Logger } from '@/domain/shared/Logger'
import { InjectionKeys } from '@/infra/modules/injection-keys'
import {
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common'
import { Errors } from '@shared/errors'
import { MentionHistoryEntry } from '@shared/models'

export interface AuditHistoryEntry {
  id: number
  entityType: string
  entityPK: Record<string, any>
  entityTextID: string
  action: string
  changedAt: Date
  changedBy: string
  changeUser: string
  changedFields: string[]
  diff: Record<string, any>
}

export interface EnrichedAuditEntry extends AuditHistoryEntry {
  enrichedDifference?: Record<string, any>
  displayMessage?: string
}

@Injectable()
export class AuditHistoryEnricher {
  constructor(
    @Inject(InjectionKeys.RoleDAO)
    private readonly roleDAO: RoleDAO,
    @Inject(InjectionKeys.ApproachDAO)
    private readonly approachDAO: ApproachDAO,
    @Inject(InjectionKeys.AuditHistoryDAO)
    private readonly auditHistoryDAO: AuditHistoryDAO,
    @Inject(InjectionKeys.CompanyDAO)
    private readonly companyDAO: CompanyDAO,
    @Inject(InjectionKeys.Logger)
    private readonly logger: Logger,
  ) {}

  async enrichHistory(ctx: Context, entries: any[]): Promise<any[]> {
    return Promise.all(
      entries.map(async (entry) => {
        try {
          const enriched = await this.enrichSingleEntry(ctx, entry)
          return enriched
        } catch (error) {
          this.logger.error(
            ctx,
            `Failed to enrich audit entry ${entry.id}`,
            error,
          )
          return {
            entry,
            changedAt: entry.changedAt.toISOString(),
            displayMessage: this.generateBasicDisplayMessage(entry),
          }
        }
      }),
    )
  }

  private async enrichSingleEntry(ctx: Context, entry: any): Promise<any> {
    const enrichedDiff = await this.enrichDiffWithNames(ctx, entry.diff ?? null)
    const enrichedFields = this.enrichFieldsWithNames(
      entry.changedFields ?? null,
    )

    let displayMessage = ''

    switch (entry.entityType?.toLowerCase()) {
      case 'ctemasdepost':
        displayMessage = this.generateThemeDisplayMessage(entry, enrichedDiff)
        break
      case 'fpost':
      default:
        displayMessage = this.generatePostDisplayMessage(entry, enrichedDiff)
        break
    }

    return {
      ...entry,
      changedAt: entry.changedAt.toISOString(),
      changedFields: enrichedFields,
      diff: enrichedDiff,
      displayMessage,
    }
  }

  private async enrichDiffWithNames(
    ctx: Context,
    diff: Record<string, { old: any; new: any }> | null,
  ): Promise<Record<string, { old: any; new: any }> | null> {
    if (!diff) return null
    const enrichedDiff: Record<string, { old: any; new: any }> = {}

    for (const [fieldName, change] of Object.entries(diff)) {
      if (
        fieldName === 'idtema' &&
        typeof change.old === 'object' &&
        typeof change.new === 'object'
      ) {
        const displayFieldName = this.getFieldDisplayName(fieldName)
        enrichedDiff[displayFieldName] = {
          old: this.formatThemeValue(change.old),
          new: this.formatThemeValue(change.new),
        }
        continue
      }

      if (
        fieldName === 'tema_adicionado' &&
        !('old' in change && 'new' in change)
      ) {
        const displayFieldName = this.getFieldDisplayName(fieldName)
        const themeName = (change as any).tema_nome || 'Tema adicionado'
        enrichedDiff[displayFieldName] = {
          old: 'N/A',
          new: themeName,
        }
        continue
      }

      if (
        fieldName === 'tema_removido' &&
        !('old' in change && 'new' in change)
      ) {
        const displayFieldName = this.getFieldDisplayName(fieldName)
        const themeName = (change as any).tema_nome || 'Tema removido'
        enrichedDiff[displayFieldName] = {
          old: themeName,
          new: 'N/A',
        }
        continue
      }

      const oldValue = await this.resolveFieldValue(ctx, fieldName, change.old)
      const newValue = await this.resolveFieldValue(ctx, fieldName, change.new)
      const displayFieldName = this.getFieldDisplayName(fieldName)

      enrichedDiff[displayFieldName] = {
        old: oldValue,
        new: newValue,
      }
    }

    return enrichedDiff
  }

  private formatThemeValue(themeValue: any): string {
    if (typeof themeValue === 'object' && themeValue?.tema_nome) {
      return `${themeValue.tema_nome}`
    }
    if (typeof themeValue === 'object' && themeValue?.idtema) {
      return `Tema ID: ${themeValue.idtema}`
    }
    return String(themeValue)
  }

  private enrichFieldsWithNames(fields: string[] | null): string[] | null {
    if (!fields) return null

    return fields.map((field) => this.getFieldDisplayName(field))
  }

  private getFieldDisplayName(field: string): string {
    const fieldDisplayNames: Record<string, string> = {
      idpolaridade: 'Polaridade',
      idpapel: 'Abordagem',
      idabordagem: 'Formato',
      idtema: 'Tema',
      curtidas: 'Curtidas',
      comentarios: 'Comentários',
      compartilhamentos: 'Compartilhamentos',
      visualizacoes: 'Visualizações',
      reacoes: 'Reações',
      proativo: 'Proativo',
      citacao_titulo: 'Citação no Título',
      idmensagem: 'ID Mensagem',
      tema_adicionado: 'Tema Adicionado',
      tema_removido: 'Tema Removido',
    }

    return fieldDisplayNames[field] || field
  }

  private async resolveFieldValue(
    ctx: Context,
    fieldName: string,
    value: any,
  ): Promise<string> {
    if (value === null || value === undefined) {
      return 'N/A'
    }

    try {
      switch (fieldName) {
        case 'idpolaridade':
          return this.resolvePolarityName(value)
        case 'idpapel':
          return await this.resolveRoleName(ctx, value)
        case 'idabordagem':
          return await this.resolveApproachName(ctx, value)
        case 'idtema':
          return this.formatThemeValue(value)
        case 'tema_adicionado':
        case 'tema_removido':
          if (typeof value === 'object' && value.tema_nome) {
            return value.tema_nome
          }
          return String(value)
        case 'curtidas':
        case 'comentarios':
        case 'compartilhamentos':
        case 'visualizacoes':
        case 'reacoes':
          return String(value)
        case 'proativo':
        case 'citacao_titulo':
          return value ? 'Sim' : 'Não'
        default:
          return String(value)
      }
    } catch (error) {
      this.logger.error(
        ctx,
        `Failed to resolve field value for ${fieldName}: ${value}`,
        error,
      )
      return String(value)
    }
  }

  private resolvePolarityName(polarityId: number): string {
    const polarityNames: Record<number, string> = {
      1: 'Favorável',
      2: 'Desfavorável',
      3: 'Positivo',
      4: 'Negativo',
      5: 'Neutro',
      6: 'Sem Regra',
    }
    return polarityNames[polarityId] || `Polaridade ${polarityId}`
  }

  private async resolveRoleName(ctx: Context, roleId: number): Promise<string> {
    try {
      const [error, rolesPaginated] = await this.roleDAO.fetchMany(
        ctx,
        {
          id: roleId,
        },
        {
          limit: 1,
          offset: 0,
          order: { name: 'ASC' },
        },
      )

      if (error || !rolesPaginated) {
        return `Abordagem ${roleId}`
      }

      const [, roles] = rolesPaginated
      return roles.length > 0 ? roles[0].name : `Abordagem ${roleId}`
    } catch (error) {
      return `Abordagem ${roleId}`
    }
  }

  private async resolveApproachName(
    ctx: Context,
    approachId: number,
  ): Promise<string> {
    try {
      const [error, approachesPaginated] = await this.approachDAO.fetchMany(
        ctx,
        {
          internalID: approachId,
        },
      )

      if (error || !approachesPaginated) {
        return `Formato ${approachId}`
      }

      const [, approaches] = approachesPaginated
      return approaches.length > 0 ?
          approaches[0].name
        : `Formato ${approachId}`
    } catch (error) {
      return `Formato ${approachId}`
    }
  }

  private generatePostDisplayMessage(entry: any, enrichedDiff: any): string {
    const changes: string[] = []

    if (enrichedDiff?.Polaridade) {
      const old = enrichedDiff.Polaridade.old
      const newVal = enrichedDiff.Polaridade.new
      changes.push(`Polaridade: ${old} → ${newVal}`)
    }

    if (enrichedDiff?.Papel) {
      const old = enrichedDiff.Papel.old
      const newVal = enrichedDiff.Papel.new
      changes.push(`Papel: ${old} → ${newVal}`)
    }

    if (enrichedDiff?.Abordagem) {
      const old = enrichedDiff.Abordagem.old
      const newVal = enrichedDiff.Abordagem.new
      changes.push(`Abordagem: ${old} → ${newVal}`)
    }

    const action = entry.action === 'UPDATE' ? 'Atualização' : entry.action
    const baseMessage = `${action} da menção`

    return changes.length > 0 ?
        `${baseMessage}: ${changes.join(', ')}`
      : baseMessage
  }

  private generateThemeDisplayMessage(entry: any, enrichedDiff: any): string {
    if (enrichedDiff?.Tema) {
      const oldTheme = enrichedDiff.Tema.old
      const newTheme = enrichedDiff.Tema.new

      return `Alteração de tema: ${oldTheme} → ${newTheme}`
    }

    if (entry.diff?.idtema) {
      const oldTheme = this.formatThemeValue(entry.diff.idtema.old)
      const newTheme = this.formatThemeValue(entry.diff.idtema.new)
      return `Alteração de tema: ${oldTheme} → ${newTheme}`
    }

    return 'Alteração de tema'
  }

  private generateBasicDisplayMessage(entry: any): string {
    const action = entry.action === 'UPDATE' ? 'Atualização' : entry.action
    const entityType = entry.entityType === 'fpost' ? 'menção' : 'tema'
    return `${action} de ${entityType}`
  }

  async getMentionHistory(
    ctx: Context,
    companyID: string,
    postID: string,
  ): Promise<MentionHistoryEntry[]> {
    const [companyError, company] = await this.companyDAO.fetchOne(ctx, {
      id: companyID,
    })
    if (companyError) {
      this.logger.error(
        ctx,
        `failed to fetch company '${companyID}'`,
        companyError,
      )
      if (Errors.matchError(companyError, ResourceNotFoundError)) {
        throw new NotFoundException()
      }
      throw new InternalServerErrorException()
    }

    const [err, entries] = await this.auditHistoryDAO.fetch(ctx, {
      entityType: { In: ['fpost', 'ctemasdepost'] },
      entityPK: { idpost: postID, idempresa: company.internalID.toString() },
    })

    if (err) {
      this.logger.error(
        ctx,
        `failed to fetch audit history for post ${postID}`,
        err,
      )
      throw new InternalServerErrorException()
    }

    if (!entries || entries.length === 0) {
      return []
    }

    const sortedEntries = entries.sort(
      (a, b) =>
        new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime(),
    )

    const enrichedEntries = await this.enrichHistory(ctx, sortedEntries)
    const groupedEntries = this.groupHistoryEntries(enrichedEntries)

    return groupedEntries
  }

  private groupHistoryEntries(entries: any[]): MentionHistoryEntry[] {
    const groups = new Map<string, any[]>()
    entries.forEach((entry) => {
      const date = new Date(entry.changedAt)
      const dateKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${date.getHours()}-${date.getMinutes()}-${date.getSeconds()}`
      const userKey = entry.changedBy || 'unknown'
      const groupKey = `${dateKey}_${userKey}`

      if (!groups.has(groupKey)) {
        groups.set(groupKey, [])
      }
      groups.get(groupKey)!.push(entry)
    })

    const consolidatedEntries: MentionHistoryEntry[] = []

    groups.forEach((groupEntries) => {
      if (groupEntries.length === 1) {
        consolidatedEntries.push(groupEntries[0])
      } else {
        const firstEntry = groupEntries[0]
        const allChangedFields = new Set<string>()
        const consolidatedDiff: Record<string, { old: any; new: any }> = {}

        const themeEntries: any[] = []
        const otherEntries: any[] = []

        groupEntries.forEach((entry) => {
          if (entry.entityType === 'ctemasdepost') {
            themeEntries.push(entry)
          } else {
            otherEntries.push(entry)
            if (entry.changedFields) {
              entry.changedFields.forEach((field: string) =>
                allChangedFields.add(field),
              )
            }
            if (entry.diff) {
              Object.assign(consolidatedDiff, entry.diff)
            }
          }
        })

        let themeUpdateIndex = 1
        let themeAddedIndex = 1
        let themeRemovedIndex = 1

        themeEntries.forEach((themeEntry) => {
          if (themeEntry.action === 'UPDATE' && themeEntry.diff?.Tema) {
            const themeKey = `Tema ${themeUpdateIndex}`
            consolidatedDiff[themeKey] = themeEntry.diff.Tema
            allChangedFields.add(themeKey)
            themeUpdateIndex++
          } else if (themeEntry.action === 'INSERT') {
            if (themeEntry.diff?.['Tema Adicionado']) {
              const addedThemeData = themeEntry.diff['Tema Adicionado']
              const themeName = addedThemeData.new || 'Tema adicionado'
              const addedKey = `Tema Adicionado ${themeAddedIndex}`

              consolidatedDiff[addedKey] = {
                old: 'N/A',
                new: themeName,
              }
              allChangedFields.add(addedKey)
              themeAddedIndex++
            } else {
              const addedKey = `Tema Adicionado ${themeAddedIndex}`
              consolidatedDiff[addedKey] = {
                old: 'N/A',
                new: 'Tema adicionado',
              }
              allChangedFields.add(addedKey)
              themeAddedIndex++
            }
          } else if (themeEntry.action === 'DELETE') {
            if (themeEntry.diff?.['Tema Removido']) {
              const removedThemeData = themeEntry.diff['Tema Removido']
              const themeName = removedThemeData.old || 'Tema removido'
              const removedKey = `Tema Removido ${themeRemovedIndex}`

              consolidatedDiff[removedKey] = {
                old: themeName,
                new: 'N/A',
              }
              allChangedFields.add(removedKey)
              themeRemovedIndex++
            } else {
              const removedKey = `Tema Removido ${themeRemovedIndex}`
              consolidatedDiff[removedKey] = {
                old: 'Tema removido',
                new: 'N/A',
              }
              allChangedFields.add(removedKey)
              themeRemovedIndex++
            }
          } else if (themeEntry.diff?.idtema) {
            const themeKey = `Tema ${themeUpdateIndex}`
            consolidatedDiff[themeKey] = {
              old: this.formatThemeValue(themeEntry.diff.idtema.old),
              new: this.formatThemeValue(themeEntry.diff.idtema.new),
            }
            allChangedFields.add(themeKey)
            themeUpdateIndex++
          }
        })

        const changes: string[] = []

        if (consolidatedDiff) {
          const sortedFields = Object.keys(consolidatedDiff).sort((a, b) => {
            const aIsTema = a.startsWith('Tema')
            const bIsTema = b.startsWith('Tema')

            if (aIsTema && !bIsTema) return 1
            if (!aIsTema && bIsTema) return -1
            if (aIsTema && bIsTema) {
              const aIsNumbered = /^Tema \d+$/.test(a)
              const bIsNumbered = /^Tema \d+$/.test(b)
              const aIsAdded = a.includes('Adicionado')
              const bIsAdded = b.includes('Adicionado')
              const aIsRemoved = a.includes('Removido')

              if (aIsNumbered && !bIsNumbered) return -1
              if (!aIsNumbered && bIsNumbered) return 1
              if (aIsAdded && aIsRemoved) return -1
              if (aIsRemoved && bIsAdded) return 1
            }

            return a.localeCompare(b)
          })

          sortedFields.forEach((fieldName) => {
            const change = consolidatedDiff[fieldName]
            changes.push(`${fieldName}: ${change.old} → ${change.new}`)
          })
        }

        const consolidatedEntry: MentionHistoryEntry = {
          id: firstEntry.id,
          tuuid: firstEntry.tuuid,
          entityType: firstEntry.entityType,
          entityPK: firstEntry.entityPK,
          entityTextId: firstEntry.entityTextId,
          action: firstEntry.action,
          changedAt: firstEntry.changedAt,
          changedBy: firstEntry.changedBy,
          changedByUsername: firstEntry.changedByUsername,
          changedFields: Array.from(allChangedFields),
          diff:
            Object.keys(consolidatedDiff).length > 0 ? consolidatedDiff : null,
          version: firstEntry.version,
          displayMessage:
            changes.length > 0 ?
              `Atualização da menção: ${changes.join(', ')}`
            : 'Atualização da menção',
        }

        consolidatedEntries.push(consolidatedEntry)
      }
    })
    return consolidatedEntries.sort(
      (a, b) =>
        new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime(),
    )
  }
}
