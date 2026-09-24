# Chimiloco

Sistema administrativo para la venta de chimichurris.

## Estructura

- `client`: landing, catálogo y panel administrativo en React + Vite.
- `server`: API Express. Los datos viven en Turso (SQLite en la nube vía libSQL), no en un archivo local, para que no se pierdan al reiniciar o redeployar.

## Base de datos (Turso)

1. Crea una cuenta gratis en https://turso.tech e instala la CLI (`curl -sSfL https://get.tur.so/install.sh | bash`).
2. Crea la base: `turso db create chimiloco`.
3. Obtén la URL: `turso db show chimiloco --url`.
4. Crea un token: `turso db tokens create chimiloco`.
5. Copia `server/.env.example` a `server/.env` y pega ambos valores en `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN`.

Las tablas se crean solas la primera vez que arranca el servidor.

## Desarrollo

Terminal 1:

```powershell
cd server
npm install
npm run dev
```

Terminal 2:

```powershell
cd client
npm install
npm run dev
```

La web queda en `http://localhost:5173` y la API en `http://localhost:3000`.

## Producción

```powershell
cd client
npm run build
```

El contenido de `client/dist` se puede desplegar como sitio estático (Render Static Site, Vercel, Netlify). La API se despliega como servicio Node ejecutando `npm start` dentro de `server`, definiendo las variables `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN` en el panel del proveedor. Como los datos ya no dependen del disco local, el servicio puede reiniciarse, redeployarse o dormir por inactividad sin perder nada.

Para cambiar la URL de la API en el frontend, define `VITE_API_URL` antes del build, por ejemplo `https://api.tudominio.com/api`.
