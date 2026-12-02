import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType('CampaignAudienceView')
export class CampaignAudienceViewDTO {
  @Field()
  id: string;

  @Field()
  name: string;
}
