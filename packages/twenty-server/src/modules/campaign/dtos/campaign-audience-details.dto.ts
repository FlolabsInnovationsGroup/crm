import { Field, Int, ObjectType } from '@nestjs/graphql';

import { CampaignAudienceSyncDTO } from 'src/modules/campaign/dtos/campaign-audience-sync.dto';
import { type CampaignAudienceSource } from 'src/modules/campaign/types/campaign-audience-mapping.type';

@ObjectType('CampaignAudienceDetails')
export class CampaignAudienceDetailsDTO {
  @Field(() => Int)
  id: number;

  @Field()
  name: string;

  @Field(() => Int)
  subscriberCount: number;

  @Field(() => String)
  source: CampaignAudienceSource;

  @Field(() => String, { nullable: true })
  viewId: string | null;

  @Field(() => String, { nullable: true })
  viewName: string | null;

  @Field(() => String, { nullable: true })
  lastSyncedAt: string | null;

  // Only while this server process remembers the list's last fill.
  @Field(() => CampaignAudienceSyncDTO, { nullable: true })
  sync: CampaignAudienceSyncDTO | null;
}
