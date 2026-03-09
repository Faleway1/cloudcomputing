# Quizzy API spec

## Unauthenticated
- `POST /auth/register`
- `POST /auth/login`
- `POST /vote`

## Authenticated (Bearer JWT)
- `GET /config`
- `GET /qrcodes/:choiceId`
- `GET /results`

## Health
- `GET /health`
