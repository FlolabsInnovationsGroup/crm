import { type ListmonkImportParams } from 'src/modules/campaign/types/listmonk-import.type';

// No overwrite flag is set, so existing names, blocklisting and list
// unsubscribes stay as they are; Listmonk adds a blocklisted address as unsubscribed.
export const buildListmonkImportParams = (
  listId: number,
): ListmonkImportParams => ({
  mode: 'subscribe',
  subscription_status: 'confirmed',
  delim: ',',
  lists: [listId],
  overwrite: false,
  overwrite_userinfo: false,
  overwrite_subscription_status: false,
});

// Listmonk reads a file whose name ends in .csv as CSV and anything else as a ZIP.
export const buildListmonkImportForm = ({
  listId,
  file,
  fileName,
}: {
  listId: number;
  file: Blob;
  fileName: string;
}): FormData => {
  const form = new FormData();

  form.append('params', JSON.stringify(buildListmonkImportParams(listId)));
  form.append('file', file, fileName);

  return form;
};
