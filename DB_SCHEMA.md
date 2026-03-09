# Quizzy database schema

```sql
users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
)

choices (
  id INTEGER PRIMARY KEY,
  label VARCHAR(50) NOT NULL
)

votes (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE,
  choice_id INTEGER NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (choice_id) REFERENCES choices(id)
)

vote_session (
  id SERIAL PRIMARY KEY,
  question TEXT NOT NULL,
  starts_at TIMESTAMP NOT NULL,
  ends_at TIMESTAMP NOT NULL
)
```
