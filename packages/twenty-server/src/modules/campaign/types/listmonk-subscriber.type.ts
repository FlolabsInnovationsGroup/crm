// The parts of Listmonk v6.2.0's GET /api/subscribers results the CRM reads.
export type ListmonkSubscriber = {
  email: string;
  status: string;
  lists: { id: number; subscription_status?: string | null }[] | null;
};

export type ListmonkSubscriberPage = {
  results: ListmonkSubscriber[] | null;
  total: number;
};
