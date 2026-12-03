CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  user_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firebase_uid  VARCHAR(128) UNIQUE NOT NULL,
  email         VARCHAR(255) UNIQUE NOT NULL,
  full_name     VARCHAR(120) NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  profile_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID UNIQUE NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  bio                 TEXT,
  location            VARCHAR(120),
  profile_picture_url TEXT
);

CREATE TABLE IF NOT EXISTS skill_categories (
  category_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_name VARCHAR(80) UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS skills (
  skill_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  skill_name  VARCHAR(120) NOT NULL,
  category_id UUID NOT NULL REFERENCES skill_categories(category_id) ON DELETE RESTRICT,
  UNIQUE (skill_name, category_id)
);

CREATE TABLE IF NOT EXISTS user_skills (
  user_skill_id     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  skill_id          UUID NOT NULL REFERENCES skills(skill_id) ON DELETE RESTRICT,
  experience_years  INT NOT NULL DEFAULT 0,
  proficiency       VARCHAR(20) NOT NULL DEFAULT 'Beginner'
    CHECK (proficiency IN ('Beginner','Intermediate','Advanced','Expert')),
  description       TEXT,
  UNIQUE (user_id, skill_id)
);

CREATE TABLE IF NOT EXISTS connections (
  connection_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id  UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  provider_id   UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  status        VARCHAR(20) NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending','Accepted','Declined')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (requester_id, provider_id)
);

CREATE TABLE IF NOT EXISTS conversations (
  conversation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS conversation_members (
  conversation_id UUID NOT NULL REFERENCES conversations(conversation_id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS messages (
  message_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES conversations(conversation_id) ON DELETE CASCADE,
  sender_id       UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  message_text    TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read_at         TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_messages_convo ON messages(conversation_id, created_at);

CREATE TABLE IF NOT EXISTS agreements (
  agreement_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id     UUID NOT NULL REFERENCES conversations(conversation_id) ON DELETE CASCADE,
  created_by          UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  service_description TEXT NOT NULL,
  agreed_price        NUMERIC(10,2) NOT NULL,
  currency            CHAR(3) NOT NULL DEFAULT 'USD',
  duration_minutes    INT NOT NULL,
  status              VARCHAR(20) NOT NULL DEFAULT 'Proposed'
    CHECK (status IN ('Proposed','Confirmed','Completed','Cancelled')),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
  review_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_id UUID NOT NULL REFERENCES agreements(agreement_id) ON DELETE CASCADE,
  reviewer_id  UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  reviewee_id  UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  rating       INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment      TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (agreement_id, reviewer_id)
);

INSERT INTO skill_categories (category_name) VALUES
  ('Programming'), ('Languages'), ('Music'), ('Design'),
  ('Mathematics'), ('Business'), ('Fitness')
ON CONFLICT DO NOTHING;