import { Field, InputType } from '@nestjs/graphql';

import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

@InputType()
export class CreateCampaignAudienceFromCsvInput {
  @Field()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  // The whole file; the service enforces the size and row limits.
  @Field()
  @IsString()
  csv: string;
}
