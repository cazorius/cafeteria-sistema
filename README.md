# Sistema de Cafetería en HTML + CSS + JS + SQLite

Construido con **HTML puro (`index.html` y `admin.html`)**, **CSS (`styles.css`)**, **JavaScript (`cliente.js` y `admin.js`)** y **SQLite** listo para **Visual Studio Code** y **Vercel**.

## Cómo ejecutar en Visual Studio Code

1. Abre la carpeta `cafeteria-html` en **Visual Studio Code**.
2. Abre la terminal (`Ctrl + ñ`) y ejecuta:
   ```bash
   npm install
   npm start
   ```
3. Abre en tu navegador:
   - **Vista Cliente (HTML):** `http://localhost:3000/`
   - **Vista Administrador (HTML):** `http://localhost:3000/admin` (Contraseña por defecto: `admin123`)

## Subir a Vercel sin perder datos SQLite

1. Sube esta carpeta a **GitHub**.
2. Crea una base de datos gratuita en **[Turso.tech](https://turso.tech)** y copia tu `DATABASE_URL` y `DATABASE_AUTH_TOKEN`.
3. Importa el repositorio en **Vercel** y configura las variables de entorno:
   - `DATABASE_URL`
   - `DATABASE_AUTH_TOKEN`
   - `ADMIN_PASSWORD`
