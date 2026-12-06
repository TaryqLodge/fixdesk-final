# Labelled architecture sketch
![Fixdesk planned architecture](architecture.svg)

Student and staff use the same responsive Next.js frontend. Supabase Auth issues a JWT. FastAPI verifies token and loads the role/residence from PostgreSQL; all data queries are scoped on the server. PostgreSQL stores the six related tables. Status update and history insertion occur in one transaction. There is no runtime AI or third-party maintenance integration. The current midterm prototype simulates this journey in browser memory, and only schema/seed code is built; API and deployment are planned.
