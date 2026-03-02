export interface IDGenerator {
  deterministic(...fields: any[]): string
}
