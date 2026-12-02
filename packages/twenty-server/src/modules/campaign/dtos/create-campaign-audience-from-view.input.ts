import { Field, InputType } from '@nestjs/graphql';

import { IsNotEmpty, IsString, IsUUID, MaxLength } from 'class-validator';

import { CAMPAIGN_AUDIENCE_LIMITS } from 'src/modules/campaign/constants/campaign-audience-limits.constant';

@InputType()
export class CreateCampaignAudienceFromViewInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(CAMPAIGN_AUDIENCE_LIMITS.nameMaxLength)
  name: string;

  @Field()
  @IsUUID()
  viewId: string;
}
