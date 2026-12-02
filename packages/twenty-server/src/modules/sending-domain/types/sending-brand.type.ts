export type SendingBrand = {
  domain: string;
  name: string;
  // Plain text: a postal address and why the reader gets these emails.
  footer: string;
  defaultSenderEmail: string | null;
  defaultReplyTo: string | null;
  listmonkTemplateId: number | null;
};

export type SendingBrandSettings = Omit<SendingBrand, 'listmonkTemplateId'>;
