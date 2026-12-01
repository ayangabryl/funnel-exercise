-- One registration per person. The same email or the same phone number is one lead, however it is typed:
-- the keys hold the email in lower case and the phone as digits only, and each may appear once.
ALTER TABLE leads ADD COLUMN email_key TEXT NOT NULL DEFAULT '';
ALTER TABLE leads ADD COLUMN phone_key TEXT NOT NULL DEFAULT '';

-- Rows stored before this rule may already repeat an email or a phone. Nothing is deleted: the earliest row of each
-- takes the key, and later repeats keep an empty one, which the indexes below leave alone.
UPDATE leads
SET email_key = lower(trim(email))
WHERE id IN (SELECT MIN(id) FROM leads GROUP BY lower(trim(email)));

UPDATE leads
SET phone_key = replace(replace(replace(replace(replace(replace(phone, ' ', ''), '-', ''), '(', ''), ')', ''), '+', ''), '.', '')
WHERE id IN (
  SELECT MIN(id) FROM leads
  GROUP BY replace(replace(replace(replace(replace(replace(phone, ' ', ''), '-', ''), '(', ''), ')', ''), '+', ''), '.', '')
);

CREATE UNIQUE INDEX leads_one_per_email ON leads (email_key) WHERE email_key <> '';
CREATE UNIQUE INDEX leads_one_per_phone ON leads (phone_key) WHERE phone_key <> '';
