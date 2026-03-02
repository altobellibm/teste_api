import { Context } from '@/domain'
import { getEntityManager } from '@/infra/modules/sql'
import { Injectable, Logger } from '@nestjs/common'
import { DataSource } from 'typeorm'

type AuditAction = 'INSERT' | 'UPDATE' | 'DELETE'

type EntityKey = Record<string, string | number>

type FieldDifference = Record<string, { old: unknown; new: unknown }>

interface AuditRecordInput {
  entityType: string
  entityKey: EntityKey
  entityTextId: string
  action: AuditAction
  changedFields: string[]
  difference: FieldDifference
  userId: string
  userName: string
}

interface UserInfo {
  id: string
  name: string
}

@Injectable()
export class MentionAuditService {
  private readonly logger = new Logger(MentionAuditService.name)

  constructor(private readonly dataSource: DataSource) {}

  async logPostFieldsUpdated(
    ctx: Context,
    postId: string,
    companyId: number,
    oldValues: Record<string, unknown>,
    newValues: Record<string, unknown>,
    user: UserInfo,
  ): Promise<void> {
    const trackableFields = [
      'idpolaridade',
      'idpapel',
      'idabordagem',
      'curtidas',
      'comentarios',
      'compartilhamentos',
      'visualizacoes',
      'reacoes',
      'proativo',
      'citacao_titulo',
    ] as const

    const changedFields: string[] = []
    const difference: FieldDifference = {}

    for (const field of trackableFields) {
      if (
        oldValues[field] !== undefined &&
        newValues[field] !== undefined &&
        oldValues[field] !== newValues[field]
      ) {
        changedFields.push(field)
        difference[field] = {
          old: oldValues[field],
          new: newValues[field],
        }
      }
    }

    if (changedFields.length === 0) {
      return
    }

    await this.logAudit(ctx, {
      entityType: 'fpost',
      entityKey: {
        idpost: postId,
        idempresa: companyId.toString(),
      },
      entityTextId: postId,
      action: 'UPDATE',
      changedFields,
      difference,
      userId: user.id,
      userName: user.name,
    })
  }

  async logThemeAdded(
    ctx: Context,
    postId: string,
    companyId: number,
    themeId: number,
    brandId: number,
    themeName: string,
    user: UserInfo,
  ): Promise<void> {
    await this.logAudit(ctx, {
      entityType: 'ctemasdepost',
      entityKey: {
        idpost: postId,
        idempresa: companyId.toString(),
      },
      entityTextId: postId,
      action: 'INSERT',
      changedFields: ['tema_adicionado'],
      difference: {
        tema_adicionado: {
          old: null,
          new: {
            idtema: themeId,
            tema_nome: themeName,
            idmarca: brandId,
          },
        },
      },
      userId: user.id,
      userName: user.name,
    })
  }

  async logThemeRemoved(
    ctx: Context,
    postId: string,
    companyId: number,
    themeId: number,
    brandId: number,
    themeName: string,
    user: UserInfo,
  ): Promise<void> {
    await this.logAudit(ctx, {
      entityType: 'ctemasdepost',
      entityKey: {
        idpost: postId,
        idempresa: companyId.toString(),
      },
      entityTextId: postId,
      action: 'DELETE',
      changedFields: ['tema_removido'],
      difference: {
        tema_removido: {
          old: {
            idtema: themeId,
            tema_nome: themeName,
            idmarca: brandId,
          },
          new: null,
        },
      },
      userId: user.id,
      userName: user.name,
    })
  }

  async logKeyMessageAdded(
    ctx: Context,
    postId: string,
    companyId: number,
    messageOrder: number,
    user: UserInfo,
  ): Promise<void> {
    await this.logAudit(ctx, {
      entityType: 'cmensagensdopost',
      entityKey: {
        idpost: postId,
        idempresa: companyId.toString(),
      },
      entityTextId: postId,
      action: 'INSERT',
      changedFields: ['mensagem_adicionada'],
      difference: {
        mensagem_adicionada: {
          old: null,
          new: { ordem_mensagem: messageOrder },
        },
      },
      userId: user.id,
      userName: user.name,
    })
  }

  async logKeyMessageRemoved(
    ctx: Context,
    postId: string,
    companyId: number,
    messageOrder: number,
    user: UserInfo,
  ): Promise<void> {
    await this.logAudit(ctx, {
      entityType: 'cmensagensdopost',
      entityKey: {
        idpost: postId,
        idempresa: companyId.toString(),
      },
      entityTextId: postId,
      action: 'DELETE',
      changedFields: ['mensagem_removida'],
      difference: {
        mensagem_removida: {
          old: { ordem_mensagem: messageOrder },
          new: null,
        },
      },
      userId: user.id,
      userName: user.name,
    })
  }

  private async logAudit(ctx: Context, input: AuditRecordInput): Promise<void> {
    if (!input.userId || !input.userName) {
      this.logger.warn(
        `Auditoria sem usuário ignorada: ${input.entityType} ${input.entityTextId}`,
      )
      return
    }

    const entityManager = getEntityManager(ctx, this.dataSource)

    try {
      await entityManager.query(
        `SELECT set_config('app.current_user_id', $1, false)`,
        [input.userId],
      )
      await entityManager.query(
        `SELECT set_config('app.current_user_name', $1, false)`,
        [input.userName],
      )

      await entityManager.query(
        `SELECT fn_insert_audit_record($1, $2, $3, $4, $5, $6)`,
        [
          input.entityType,
          JSON.stringify(input.entityKey),
          input.entityTextId,
          input.action,
          input.changedFields,
          JSON.stringify(input.difference),
        ],
      )
    } catch (error) {
      this.logger.error(
        `Erro ao registrar auditoria: ${input.entityType} ${input.entityTextId}`,
        error,
      )
    }
  }
}
