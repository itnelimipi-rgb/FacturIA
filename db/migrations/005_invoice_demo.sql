CREATE TABLE app_invoice_demo_settings (
  user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  issuer jsonb NOT NULL CHECK (jsonb_typeof(issuer) = 'object'),
  next_folio integer NOT NULL DEFAULT 1 CHECK (next_folio > 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE app_invoice_demo_clients (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  rfc text NOT NULL CHECK (rfc ~ '^[A-Z&Ñ]{3,4}[0-9]{6}[A-Z0-9]{3}$'),
  details jsonb NOT NULL CHECK (jsonb_typeof(details) = 'object'),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, rfc)
);

CREATE TABLE app_invoice_demo_sales (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  id uuid NOT NULL,
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'saved', 'canceled')),
  description text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 1600),
  payload jsonb NOT NULL CHECK (jsonb_typeof(payload) = 'object'),
  folio integer CHECK (folio > 0),
  output jsonb CHECK (jsonb_typeof(output) = 'object'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (status = 'draft' AND folio IS NULL AND output IS NULL) OR
    (status IN ('saved', 'canceled') AND folio IS NOT NULL AND output IS NOT NULL)
  ),
  PRIMARY KEY (user_id, id),
  UNIQUE (user_id, folio)
);

CREATE INDEX invoice_demo_sales_recent_idx ON app_invoice_demo_sales (user_id, created_at DESC);
