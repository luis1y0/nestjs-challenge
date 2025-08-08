# Nest project 

## Dependencias

```shell
cd backend
npm install
```

## Variables de entorno

Archivo `.env`:

```
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=my_db
```

## Comandos docker compose

```
docker compose up -d --build
docker compose logs -f
docker compose down
```

## Prueba automatizada

```
npm run test:e2e
```

## Endpoints

```
/users
/tasks
/api (swagger)
```
