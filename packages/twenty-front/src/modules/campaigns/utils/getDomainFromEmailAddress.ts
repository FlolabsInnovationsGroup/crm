// Accepts a bare address or Listmonk's `"Name" <local@domain>` form.
export const getDomainFromEmailAddress = (address: string): string | null => {
  const bracketedAddress = /<([^<>]+)>\s*$/.exec(address)?.[1];
  const email = (bracketedAddress ?? address).trim();
  const atIndex = email.lastIndexOf('@');

  if (atIndex <= 0 || atIndex === email.length - 1) {
    return null;
  }

  return email.slice(atIndex + 1).toLowerCase();
};
