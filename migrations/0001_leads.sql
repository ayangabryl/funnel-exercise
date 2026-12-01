-- One row per registration. The form's four details, the visitor's checkpoint answers, and the campaign that brought them.
CREATE TABLE leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  consent INTEGER NOT NULL,
  -- JSON: { "experience": "Never", ... }
  answers TEXT NOT NULL DEFAULT '{}',
  -- JSON: the click id and the campaign fields from the URL
  attribution TEXT NOT NULL DEFAULT '{}',
  -- A hash of the caller's address, used only to limit how often one visitor can register. The address is not stored.
  visitor TEXT NOT NULL
);

CREATE INDEX leads_by_time ON leads (created_at);
CREATE INDEX leads_by_visitor ON leads (visitor, created_at);
