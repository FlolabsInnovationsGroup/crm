import { type ListmonkSubscriber } from 'src/modules/campaign/types/listmonk-subscriber.type';

// Listmonk's unsubscribe link only unsubscribes from the campaign's lists, so an
// unsubscribe from any list counts as opting out of every new audience.
export const isListmonkSubscriberOptedOut = ({
  status,
  lists,
}: ListmonkSubscriber): boolean =>
  status === 'blocklisted' ||
  (lists ?? []).some(
    ({ subscription_status }) => subscription_status === 'unsubscribed',
  );
