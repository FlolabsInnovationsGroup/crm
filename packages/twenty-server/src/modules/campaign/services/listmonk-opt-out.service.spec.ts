import { type ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';
import { ListmonkOptOutService } from 'src/modules/campaign/services/listmonk-opt-out.service';

const subscriber = (
  email: string,
  status = 'enabled',
  subscriptionStatuses: string[] = ['confirmed'],
) => ({
  email,
  status,
  lists: subscriptionStatuses.map((subscription_status, index) => ({
    id: index + 1,
    subscription_status,
  })),
});

describe('ListmonkOptOutService', () => {
  it('collects blocklisted people and anyone unsubscribed from any list, page by page', async () => {
    const firstPage = Array.from({ length: 1_000 }, (_, index) =>
      subscriber(`person${index}@example.com`),
    );

    firstPage[3] = subscriber('Blocked@Example.com', 'blocklisted', []);
    firstPage[4] = subscriber('left-one-list@example.com', 'enabled', [
      'confirmed',
      'unsubscribed',
    ]);

    const request = jest
      .fn()
      .mockResolvedValueOnce({ results: firstPage, total: 1_002 })
      .mockResolvedValueOnce({
        results: [
          subscriber('unconfirmed@example.com', 'enabled', ['unconfirmed']),
          { email: 'no-lists@example.com', status: 'enabled', lists: null },
        ],
        total: 1_002,
      });
    const service = new ListmonkOptOutService({
      request,
    } as unknown as ListmonkClientService);

    await expect(service.listOptedOutEmails()).resolves.toEqual(
      new Set(['blocked@example.com', 'left-one-list@example.com']),
    );
    expect(request.mock.calls.map(([{ path }]) => path)).toEqual([
      '/api/subscribers?page=1&per_page=1000&order_by=id&order=asc',
      '/api/subscribers?page=2&per_page=1000&order_by=id&order=asc',
    ]);
  });

  it('stops on an empty first page', async () => {
    const request = jest.fn().mockResolvedValue({ results: null, total: 0 });
    const service = new ListmonkOptOutService({
      request,
    } as unknown as ListmonkClientService);

    await expect(service.listOptedOutEmails()).resolves.toEqual(new Set());
    expect(request).toHaveBeenCalledTimes(1);
  });
});
