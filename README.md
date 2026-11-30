# 🐾 TUKI-TUKI · Finanzas en Pareja con Gatitos

Aplicación web instalable (**PWA**) construida con **Next.js + React + Supabase Realtime** para que dos personas enlacen sus finanzas compartidas con un código de invitación y vean **al instante** todo lo que el otro añade, edita o elimina.

## ✨ Funciones principales

- **Temática caricaturesca de gatitos** con colores llamativos, 6 avatares de gatito personalizables y diseño táctil adaptado a celular y PC.
- **Elección de moneda al crear el espacio** (`USD`, `MXN`, `PEN`, `COP`, `EUR`, `ARS`, `CLP`, `BRL`, `BOB`, `GTQ`), modificable después en ajustes.
- **Enlace de pareja con código o enlace secreto** (máximo 2 integrantes por espacio, protegido con Row Level Security).
- **Ingresos y gastos compartidos** con categorías coloridas, buscador, filtros por tipo y por persona, y resumen visual de gastos por categoría.
- **Huellitas en vivo (historial en tiempo real):** cada adición, edición o eliminación queda registrada con el gatito que la hizo y dispara una alerta instantánea en la pantalla de tu pareja.
- **Modo Demo interactivo integrado:** funciona sin configurar claves todavía, con botón para cambiar entre ambos gatitos y sincronización entre pestañas del navegador.

## 🚀 Desarrollo local

```bash
npm install
npm run dev
```

Abre `http://localhost:3000` en tu navegador.

## ☁️ Conectar Supabase (sincronización real entre dos celulares)

1. Crea un proyecto gratuito en [supabase.com](https://supabase.com).
2. Ve a **SQL Editor → New Query**, pega todo el contenido de [`supabase/schema.sql`](./supabase/schema.sql) y presiona **Run**.
3. Ve a **Project Settings → API** y copia:
   - `Project URL`
   - `anon public key`
4. Crea un archivo `.env.local` en la raíz del proyecto (puedes basarte en `.env.example`):

```env
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-anon-key-aqui
```

5. Reinicia el servidor (`npm run dev`). Automáticamente se activará el registro/login real y la sincronización en tiempo real por Supabase.

## 📱 Publicar en Vercel e instalar como App en el celular

1. Sube este repositorio a GitHub y conéctalo en [vercel.com](https://vercel.com).
2. Agrega las variables de entorno `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` en Vercel.
3. Despliega y abre el enlace en ambos celulares:
   - **Android (Chrome):** toca **Instalar app** (o menú ⋮ → *Añadir a pantalla de inicio*).
   - **iPhone (Safari):** toca el botón **Compartir** → *Añadir a pantalla de inicio*.
