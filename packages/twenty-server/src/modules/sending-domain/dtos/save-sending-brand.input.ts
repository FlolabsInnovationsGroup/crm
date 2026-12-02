import { Field, InputType } from '@nestjs/graphql';

@InputType()
export class SaveSendingBrandInput {
  @Field()
  domain: string;

  @Field()
  name: string;

  @Field()
  footer: string;

  @Field(() => String, { nullable: true })
  defaultSenderEmail?: string | null;

  @Field(() => String, { nullable: true })
  defaultReplyTo?: string | null;
}
