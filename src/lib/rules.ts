// One set of rules for the form, used by the browser and by the register endpoint,
// so a value that passes on screen can never be refused by the server.

export interface Lead {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  consent: boolean;
}

export type LeadField = keyof Lead;
export type LeadErrors = Partial<Record<LeadField, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const digits = (value: string) => value.replace(/\D/g, '');

const rules: { [Field in LeadField]: (value: Lead[Field]) => string } = {
  firstName: (value) => (value.trim() ? '' : 'Add your first name.'),
  lastName: (value) => (value.trim() ? '' : 'Add your last name.'),
  email: (value) => (EMAIL.test(value.trim()) ? '' : 'That email looks incomplete. Check the part after the @.'),
  phone: (value) => {
    const count = digits(value).length;
    return count >= 8 && count <= 15 ? '' : 'Add a number we can call, with its country code.';
  },
  consent: (value) => (value === true ? '' : 'Tick the box so a specialist can call you.'),
};

/** Returns a message for each given field that fails; an empty object means all pass. */
export function validate(lead: Lead, fields: readonly LeadField[] = Object.keys(rules) as LeadField[]): LeadErrors {
  const errors: LeadErrors = {};
  for (const field of fields) {
    const message = (rules[field] as (value: unknown) => string)(lead[field]);
    if (message) errors[field] = message;
  }
  return errors;
}

export function toLead(data: Record<string, unknown>): Lead {
  const text = (key: string) => String(data[key] ?? '').trim();
  return {
    firstName: text('firstName'),
    lastName: text('lastName'),
    email: text('email'),
    phone: text('phone'),
    consent: data.consent === true,
  };
}
