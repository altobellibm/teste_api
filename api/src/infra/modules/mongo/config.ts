import { Mutex } from 'async-mutex'
import { Db, MongoClient } from 'mongodb'

import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import { asyncResult, PromisedResult } from '@/domain'
import { Env } from '@/envs'

@Injectable()
export class MongoConnector {
  private readonly mutex = new Mutex()
  private readonly mongoClient: MongoClient
  private db: Db

  constructor(private readonly cfgSvc: ConfigService) {
    const uri =
      this.cfgSvc.get<string>(Env.MONGO_URI) ?? 'mongodb://localhost:27017'
    const tls = this.cfgSvc.get<boolean>(Env.MONGO_TLS)
    const tlsAllowInvalidHostnames = this.cfgSvc.get<boolean>(
      Env.MONGO_TLS_ALLOW_INVALID_HOSTS,
    )
    const tlsCAFile = this.cfgSvc.get<string>(Env.MONGO_TLS_CERT_PATH)
    this.mongoClient = new MongoClient(uri, {
      tls,
      tlsAllowInvalidHostnames,
      tlsCAFile,
    })
  }

  async getConnection(): PromisedResult<Db> {
    if (this.db) return [undefined, this.db]
    const [mutexError, releaser] = await asyncResult(this.mutex.acquire())
    if (mutexError) return [mutexError]
    const [connError] = await asyncResult(this.mongoClient.connect())
    if (connError) return [connError]
    const dbName = this.cfgSvc.get<string>(Env.MONGO_DB_NAME) ?? 'fsbreports'
    this.db = this.mongoClient.db(dbName)
    releaser()
    return [undefined, this.db]
  }
}
