import { Field, InputType } from '@nestjs/graphql';

import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

import { CAMPAIGN_AUDIENCE_LIMITS } from 'src/modules/campaign/constants/campaign-audience-limits.constant';

@InputType()
export class CreateCampaignAudienceFromCsvInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(CAMPAIGN_AUDIENCE_LIMITS.nameMaxLength)
  name: string;

  // The whole file; the service enforces the size and row limits.
  @Field()
  @IsString()
  csv: string;
}
