import { isNonEmptyString } from '@sniptt/guards';

export type ReviewDoneWebhookConfig = {
  url: string;
  secret: string;
};

// Off unless both are set.
export const getReviewDoneWebhookConfig =
  (): ReviewDoneWebhookConfig | null => {
    const url = process.env.FLOLABS_REVIEW_DONE_WEBHOOK_URL?.trim();
    const secret = process.env.FLOLABS_REVIEW_DONE_WEBHOOK_SECRET?.trim();

    if (!isNonEmptyString(url) || !isNonEmptyString(secret)) {
      return null;
    }

    return { url, secret };
  };
