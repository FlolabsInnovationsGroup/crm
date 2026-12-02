// Listmonk v6 campaign template. `{{ template "content" . }}` is required once;
// `{{ UnsubscribeURL }}` and `{{ TrackView }}` are Listmonk template functions.
// %BRAND_NAME% and %BRAND_FOOTER% are filled by buildBrandTemplateBody.
export const BRAND_TEMPLATE_BODY = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{ .Campaign.Subject }}</title>
</head>
<body style="background:#f4f4f5;margin:0;padding:24px 12px;font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#18181b;">
<div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:6px;padding:32px;font-size:15px;line-height:1.6;">
{{ template "content" . }}
</div>
<div style="max-width:600px;margin:16px auto 0;text-align:center;font-size:12px;line-height:1.5;color:#71717a;">
<p style="margin:0 0 8px;font-weight:600;">%BRAND_NAME%</p>
<p style="margin:0 0 8px;">%BRAND_FOOTER%</p>
<p style="margin:0;"><a href="{{ UnsubscribeURL }}" style="color:#71717a;">Unsubscribe</a></p>
</div>
{{ TrackView }}
</body>
</html>
`;

export const BRAND_TEMPLATE_NAME_PREFIX = 'CRM brand: ';
