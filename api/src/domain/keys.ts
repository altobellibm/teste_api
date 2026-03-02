import { Env } from '@/envs'

export enum Keys {
  BucketSpreadsheet = Env.UPLOADS_STORAGE_BUCKET_NAME,
  TempStorageBucketName = Env.TEMP_STORAGE_BUCKET_NAME,
  MentionsSpreadsheetUrlExpiresInSeconds = Env.MENTIONS_SPREADSHEET_URL_EXPIRES_IN_SECONDS,
  ReportsStorageBucketName = Env.REPORTS_STORAGE_BUCKET_NAME,
  ReportsStorageUrlExpiresInSeconds = Env.REPORTS_STORAGE_URL_EXPIRES_IN_SECONDS,
  QueueSpreadSheetUploaded = Env.SPREADSHEET_UPLOADED_QUEUE,
  QueueReportRequested = Env.REPORT_REQUESTED_QUEUE,
  LambdaMakerName = Env.LAMBDA_MAKER_NAME,
  ProfilePicBucketName = Env.AWS_PROFILE_PICTURE_BUCKET_NAME,
  PromptDefaultTemperature = Env.PROMPT_DEFAULT_TEMPERATURE,
  PromptCommonHeaderPrefix = Env.PROMPT_COMMON_HEADER_PREFIX,
  PromptCommonSystemMessagePrefix = Env.PROMPT_COMMON_SYSTEM_MESSAGE_PREFIX,
  QueueClassificationTestUploaded = Env.CLASSIFICATION_TEST_UPLOADED_QUEUE,
  QueueClassificationTestUpdated = Env.CLASSIFICATION_TEST_UPDATED_QUEUE,
  ClassificationTestBucketName = Env.CLASSIFICATION_TEST_BUCKET_NAME,
  QueueClassificationTestUpdatedExpiresInSeconds = Env.CLASSIFICATION_TEST_UPDATED_QUEUE_EXPIRES_IN_SECONDS,
}
