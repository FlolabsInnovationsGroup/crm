// Listmonk v6.2.0 internal/subimporter: the Status* values and SessionOpt.
export type ListmonkImportStatusValue =
  | 'none'
  | 'importing'
  | 'stopping'
  | 'finished'
  | 'failed';

export type ListmonkImportStatus = {
  name: string;
  total: number;
  imported: number;
  status: ListmonkImportStatusValue;
};

export type ListmonkImportParams = {
  mode: 'subscribe';
  subscription_status: 'confirmed';
  delim: ',';
  lists: number[];
  overwrite: false;
  overwrite_userinfo: false;
  overwrite_subscription_status: false;
};

export type ListmonkListBody = {
  name: string;
  type: 'private';
  optin: 'single';
  tags: string[];
};
