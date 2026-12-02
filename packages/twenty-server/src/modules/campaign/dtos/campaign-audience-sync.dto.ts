import { Field, Int, ObjectType } from '@nestjs/graphql';

import {
  type CampaignAudienceSyncErrorCode,
  type CampaignAudienceSyncStatus,
} from 'src/modules/campaign/types/campaign-audience-sync.type';

@ObjectType('CampaignAudienceSync')
export class CampaignAudienceSyncDTO {
  @Field(() => String)
  status: CampaignAudienceSyncStatus;

  @Field(() => String, { nullable: true })
  errorCode: CampaignAudienceSyncErrorCode | null;

  @Field(() => String, { nullable: true })
  errorDetail: string | null;

  @Field(() => Int)
  matchedCount: number;

  @Field(() => Int)
  queuedCount: number;

  @Field(() => Int)
  skippedCount: number;

  @Field(() => Int)
  optedOutCount: number;

  @Field(() => Int)
  importedCount: number;

  @Field()
  listRemoved: boolean;

  @Field()
  fileSent: boolean;

  @Field()
  updatedAt: string;
}
