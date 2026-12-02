import { ListmonkClientService } from 'src/modules/campaign/services/listmonk-client.service';

describe('ListmonkClientService', () => {
  let fetchMock: jest.SpyInstance;

  beforeEach(() => {
    process.env.LISTMONK_API_URL = 'http://listmonk:9000/';
    process.env.LISTMONK_API_USER = 'crm';
    process.env.LISTMONK_API_TOKEN = 'token';
    fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ data: { id: 1 } })));
  });

  afterEach(() => {
    jest.restoreAllMocks();
    delete process.env.LISTMONK_API_URL;
    delete process.env.LISTMONK_API_USER;
    delete process.env.LISTMONK_API_TOKEN;
  });

  it('sends JSON bodies with a JSON content type', async () => {
    await new ListmonkClientService().request({
      method: 'POST',
      path: '/api/lists',
      body: { name: 'Applicants' },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'http://listmonk:9000/api/lists',
      expect.objectContaining({
        body: '{"name":"Applicants"}',
        headers: {
          Authorization: 'token crm:token',
          'Content-Type': 'application/json',
        },
      }),
    );
  });

  it('sends FormData as multipart, letting fetch set the boundary', async () => {
    const form = new FormData();

    form.append('params', '{}');

    await new ListmonkClientService().request({
      method: 'POST',
      path: '/api/import/subscribers',
      body: form,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'http://listmonk:9000/api/import/subscribers',
      expect.objectContaining({
        body: form,
        headers: { Authorization: 'token crm:token' },
      }),
    );
  });
});
