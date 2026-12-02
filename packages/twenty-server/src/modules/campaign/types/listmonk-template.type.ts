// The parts of Listmonk v6.2.0's /api/templates responses the CRM reads.
export type ListmonkTemplate = {
  id: number;
  name: string;
  type: string;
};

export type ListmonkTemplateBody = {
  name: string;
  type: 'campaign';
  subject: string;
  body: string;
};
