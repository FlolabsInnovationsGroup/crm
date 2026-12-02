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

const CRM_API_PROFILE = {
  user_role: {
    permissions: [
      'lists:get_all',
      'lists:manage_all',
      'subscribers:get_all',
      'subscribers:manage',
      'subscribers:import',
    ],
  },
};

describe('ListmonkOptOutService', () => {
  let subscriberPages: unknown[];
  let profile: unknown;
  let request: jest.Mock;
  let service: ListmonkOptOutService;

  beforeEach(() => {
    profile = CRM_API_PROFILE;
    subscriberPages = [];
    request = jest.fn(async ({ path }) => {
      if (path === '/api/profile') {
        return profile;
      }

      return subscriberPages.shift() ?? { results: [], per_page: 1_000 };
    });
    service = new ListmonkOptOutService({
      request,
    } as unknown as ListmonkClientService);
  });

  it('collects blocklisted people and anyone unsubscribed from any list, until a short page', async () => {
    const firstPage = Array.from({ length: 1_000 }, (_, index) =>
      subscriber(`person${index}@example.com`),
    );

    firstPage[3] = subscriber('Blocked@Example.com', 'blocklisted', []);
    firstPage[4] = subscriber('left-one-list@example.com', 'enabled', [
      'confirmed',
      'unsubscribed',
    ]);
    // Listmonk's total can lag behind; it must not end the read early.
    subscriberPages = [
      { results: firstPage, per_page: 1_000, total: 10 },
      {
        results: [
          subscriber('unconfirmed@example.com', 'enabled', ['unconfirmed']),
          { email: 'no-lists@example.com', status: 'enabled', lists: null },
        ],
        per_page: 1_000,
        total: 10,
      },
    ];

    await expect(service.listOptedOutEmails()).resolves.toEqual(
      new Set(['blocked@example.com', 'left-one-list@example.com']),
    );
    expect(request.mock.calls.map(([{ path }]) => path)).toEqual([
      '/api/profile',
      '/api/subscribers?page=1&per_page=1000&order_by=id&order=asc',
      '/api/subscribers?page=2&per_page=1000&order_by=id&order=asc',
    ]);
  });

  it('stops on an empty first page', async () => {
    subscriberPages = [{ results: null, per_page: 1_000 }];

    await expect(service.listOptedOutEmails()).resolves.toEqual(new Set());
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('refuses to read when the API user cannot see every subscriber', async () => {
    profile = {
      user_role: { permissions: ['subscribers:get', 'subscribers:import'] },
    };

    await expect(service.listOptedOutEmails()).rejects.toMatchObject({
      code: 'optOutCheckNotAllowed',
    });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('fails when Listmonk pages differently than asked', async () => {
    subscriberPages = [
      { results: [subscriber('ada@example.com')], per_page: 50 },
    ];

    await expect(service.listOptedOutEmails()).rejects.toMatchObject({
      code: 'optOutCheckFailed',
    });
  });
});
