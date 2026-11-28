# Vaca-frontend
## Vaca web application

React interface for the screens of the technical specification: vacancies (search, filters, infinite list, details,
saved, history, comparison), market analytics, tariff plans with a sandbox payment form, profile (settings,
notifications, Telegram link, payments) and a management area for managers and admins. Sign up, log in and password
reset are the Keycloak pages of the realm `vaca_realm`.

Run the backend with `docker compose -f docker-compose.yml -f docker-compose.vaca.yml up --build` in
`backend/deployments`, copy `.env.example` to `.env`, then `npm run dev`.
