// Same lists as parse-campaign-audience-csv.util.ts on the server. Compared
// after lowercasing and dropping everything but letters and digits.
export const CAMPAIGN_AUDIENCE_CSV_HEADERS = {
  email: [
    'email',
    'emailaddress',
    'mail',
    'emails',
    'primaryemail',
    'emailsprimaryemail',
  ],
  name: ['name', 'fullname', 'contactname', 'displayname'],
  firstName: ['firstname', 'givenname', 'namefirstname'],
  lastName: ['lastname', 'surname', 'familyname', 'namelastname'],
} as const;
