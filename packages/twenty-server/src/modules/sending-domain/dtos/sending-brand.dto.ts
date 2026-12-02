import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType('SendingBrand')
export class SendingBrandDTO {
  @Field()
  domain: string;

  @Field()
  name: string;

  @Field()
  footer: string;

  @Field(() => String, { nullable: true })
  defaultSenderEmail: string | null;

  @Field(() => String, { nullable: true })
  defaultReplyTo: string | null;
}
