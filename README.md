# PcDigital HelpDesk & Asset Control

Sistema web de gestión de tickets de soporte y control de activos de TI para **PCDIGITAL COM MX, SA DE CV**.

Proyecto final de la experiencia educativa **Programación de Sistemas Basados en Web** (2026-2), Facultad de Ingeniería Eléctrica y Electrónica, Universidad Veracruzana.
Facilitadora: Mtra. Yadira Fleitas Toranzo.

## 1. Objetivo

Centralizar en una sola aplicación los reportes de fallas de cómputo, red y software interno que hoy llegan por correo o en persona al área de Sistemas. El sistema asigna folios con estados rastreables, distribuye el trabajo entre los técnicos respetando reglas de carga, conserva una bitácora de diagnósticos por ticket y vincula cada falla con el inventario de equipos, incluidos sus mantenimientos preventivos.

### Usuarios

| Rol | Descripción |
|---|---|
| Solicitante | Personal administrativo y comercial que reporta fallas de los equipos bajo su resguardo. |
| Técnico | Personal de Sistemas que diagnostica y resuelve los tickets que tiene asignados. |
| Administrador | Jefatura de TI: asigna técnicos, administra el inventario, programa preventivos, cierra y reabre tickets. |

### Integrantes

| Integrante | Matrícula |
|---|---|
| Raúl Hernández Huerta | S21020227 |
| Othon Lozano Vidal | S22019632 |
| Naelson Paredes Sosa | S22022109 |
| Carlos Alberto Ureña Andrade | S22002224 |

## 2. Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | React 19 (SPA) con Vite y React Router |
| Backend | Node.js 22 LTS con Express 5 (API REST por capas: rutas, controladores, servicios y repositorios con inyección de dependencias) |
| Base de datos principal | MongoDB 7 con Mongoose |
| Comparativa acotada | PostgreSQL 16 con Sequelize (solo para el script de comparación) |
| Autenticación | Contraseñas con hash bcrypt y token JWT en el encabezado `Authorization: Bearer` |
| Pruebas | Vitest y Supertest (API) |
| Contenedores | Docker y Docker Compose |

## 3. Requisitos

- Node.js 22 LTS o superior (incluye npm). Probado con Node.js 22 y 24.
- Git.
- Una de estas dos opciones para MongoDB:
  - **MongoDB Community Server 7 o superior instalado localmente** (no requiere Docker).
  - **Docker Desktop**: levanta MongoDB y PostgreSQL en contenedores.

## 4. Instalación

```bash
git clone https://github.com/OthonLozano/PcDigital-HelpDesk-Asset-Control-.git
cd PcDigital-HelpDesk-Asset-Control-
```

### Configuración (variables de entorno)

El repositorio incluye dos plantillas. Ninguna contiene contraseñas reales.

| Archivo | Se copia como | Uso |
|---|---|---|
| `.env.example` | `.env` (raíz) | Credenciales de los contenedores de Docker Compose |
| `backend/.env.example` | `backend/.env` | Ejecución del backend con Node.js en modo local |

```bash
cp .env.example .env
cp backend/.env.example backend/.env
```

Si ejecuta el proyecto **sin Docker**, solo necesita `backend/.env` (vea la opción B del apartado 5); el `.env` de la raíz no se usa.

Después de copiarlos, cambie `JWT_SECRET` y las contraseñas. **La contraseña de MongoDB en `backend/.env` (dentro de `MONGO_URI`) debe ser la misma que `MONGO_PASSWORD` en el `.env` de la raíz.**

| Variable (`backend/.env`) | Descripción |
|---|---|
| `PORT` | Puerto de la API (4000 por defecto) |
| `JWT_SECRET` | Clave con la que se firman los tokens JWT |
| `MONGO_URI` | Cadena de conexión a MongoDB |
| `PG_URI` | Cadena de conexión a PostgreSQL (solo para la comparativa) |

## 5. Preparar la base de datos

La **estructura** de la base está definida en los esquemas de Mongoose de `backend/src/models/`: tipos de dato, campos obligatorios, valores permitidos, índices únicos y relaciones. MongoDB crea las colecciones al insertar el primer documento.

| Modelo | Colección | Archivo |
|---|---|---|
| Usuario | `usuarios` | `backend/src/models/Usuario.js` |
| ActivoTI | `activotis` | `backend/src/models/ActivoTI.js` |
| CategoriaIncidencia | `categoriaincidencias` | `backend/src/models/CategoriaIncidencia.js` |
| Ticket | `tickets` | `backend/src/models/Ticket.js` |
| BitacoraSeguimiento | `bitacoraseguimientos` | `backend/src/models/BitacoraSeguimiento.js` |

Los **datos de prueba** se cargan con `backend/src/seed.js`. **El script borra las colecciones y las vuelve a llenar.** Inserta 5 usuarios (1 Administrador, 2 Técnicos y 2 Solicitantes), 4 categorías, 4 equipos, 2 tickets y 1 registro de bitácora.

### Opción A: con Docker (recomendada)

```bash
docker compose up -d mongodb postgres
cd backend
npm install
npm run seed
```

### Opción B: con MongoDB instalado localmente (sin Docker)

**1. Encender MongoDB.** En una terminal que debe quedar abierta mientras se usa el sistema:

```bash
mkdir -p ~/data/db
mongod --dbpath ~/data/db
```

Si MongoDB se instaló como servicio (por ejemplo, con Homebrew en macOS o con el instalador de Windows), basta con iniciar el servicio. Para comprobar que responde:

```bash
mongosh --eval "db.runCommand({ ping: 1 })"   # debe mostrar { ok: 1 }
```

**2. Crear `backend/.env`.** Una instalación local de MongoDB no tiene autenticación por defecto, por lo que la cadena de conexión no lleva usuario ni contraseña. `PG_URI` se deja vacía porque solo la usa la comparativa con PostgreSQL.

```env
PORT=4000
JWT_SECRET=una_clave_larga_para_pruebas
MONGO_URI=mongodb://localhost:27017/pcdigital_helpdesk
PG_URI=
```

**3. Instalar dependencias y cargar los datos de prueba:**

```bash
cd backend
npm install
npm run seed      # debe terminar con "Seed completado con exito"
```

Para consultar los datos se puede usar MongoDB Compass (conexión `mongodb://localhost:27017`, base `pcdigital_helpdesk`) o `mongosh pcdigital_helpdesk`.

### Problemas frecuentes

| Mensaje | Causa | Solución |
|---|---|---|
| `ECONNREFUSED 127.0.0.1:27017` | MongoDB no está encendido | Inicie `mongod` (paso 1) |
| `Authentication failed` | `MONGO_URI` incluye usuario y contraseña, pero MongoDB local no usa autenticación | Use `mongodb://localhost:27017/pcdigital_helpdesk` |
| `No se encontró la variable de entorno MONGO_URI` | No existe `backend/.env` o el comando se ejecutó fuera de `backend` | Cree el archivo y ejecute los comandos dentro de `backend` |
| `EADDRINUSE` en el puerto 4000 o 5173 | El puerto ya está en uso | Cierre la otra ejecución o cambie `PORT` |
| "Failed to fetch" al iniciar sesión | La API no está encendida | Ejecute `npm run dev` en `backend` |

### Cuentas de prueba

Todas usan la contraseña `Recuerdame123`. Son datos ficticios de prueba.

| Rol | Correo |
|---|---|
| Administrador | admin@pcdigital.com.mx |
| Técnico | tecnico1@pcdigital.com.mx |
| Técnico | tecnico2@pcdigital.com.mx |
| Solicitante | ana.gomez@pcdigital.com.mx |
| Solicitante | luis.perez@pcdigital.com.mx |

## 6. Ejecución

### Modo desarrollo (dos terminales)

```bash
# Terminal 1: API
cd backend
npm run dev

# Terminal 2: frontend
cd frontend
npm install
npm run dev
```

### Sistema completo con Docker

```bash
docker compose up -d --build
docker compose exec backend node src/seed.js
```

### Direcciones locales

| Servicio | Modo desarrollo | Docker Compose |
|---|---|---|
| Frontend | http://localhost:5173 | http://localhost:8080 |
| API | http://localhost:4000/api | http://localhost:8080/api (Nginx la redirige a la API) |
| Estado de la API | http://localhost:4000/api/health | http://localhost:8080/api/health |
| MongoDB | localhost:27017 | localhost:27017 |

### Pruebas y comparativa

```bash
cd backend
npm test             # 10 pruebas de la API con Vitest y Supertest (no requieren base de datos)
npm run compare:pg   # Comparativa acotada MongoDB vs PostgreSQL (requiere ambos contenedores)
```

Las pruebas inyectan repositorios en memoria en lugar de los de MongoDB. Así se validan las reglas de negocio, los roles y los códigos HTTP sin una base de datos.

## 7. Rutas principales de la API

Todas las rutas usan el prefijo `/api`. Excepto `health`, `register` y `login`, todas requieren el encabezado `Authorization: Bearer <token>`.

### Autenticación

| Método | Ruta | Rol | Propósito |
|---|---|---|---|
| GET | `/health` | Público | Comprobar que la API está en línea |
| POST | `/auth/register` | Público | Registrar una cuenta (siempre con rol Solicitante) |
| POST | `/auth/login` | Público | Iniciar sesión y obtener el token JWT |
| GET | `/auth/me` | Autenticado | Consultar el perfil de la sesión actual |

### Catálogos

| Método | Ruta | Rol | Propósito |
|---|---|---|---|
| GET | `/categorias` | Autenticado | Listar las categorías de incidencia activas |
| POST | `/categorias` | Administrador | Crear una categoría |
| GET | `/usuarios` | Administrador (o `?rol=Tecnico` para cualquier rol) | Listar usuarios activos |
| POST | `/usuarios` | Administrador | Crear un usuario con rol específico |
| PATCH | `/usuarios/:id/baja` | Administrador | Desactivar un usuario (baja lógica) |

### Inventario y mantenimiento preventivo (Proceso 3)

| Método | Ruta | Rol | Propósito |
|---|---|---|---|
| GET | `/activos` | Autenticado (el Solicitante solo ve sus equipos) | Listar equipos con filtros |
| GET | `/activos/:id` | Autenticado | Ver la ficha y el historial de tickets de un equipo |
| POST | `/activos` | Administrador | Registrar un equipo |
| PATCH | `/activos/:id` | Administrador, Técnico | Actualizar datos del equipo |
| POST | `/activos/:id/preventivo` | Administrador | Programar una orden de mantenimiento preventivo |
| PATCH | `/activos/:id/baja` | Administrador | Baja lógica (se conserva el historial) |
| DELETE | `/activos/:id` | Administrador | Eliminar un equipo registrado por error; se rechaza si tiene historial |

### Tickets y bitácora (Procesos 1 y 2)

| Método | Ruta | Rol | Propósito |
|---|---|---|---|
| GET | `/tickets` | Autenticado (cada rol ve lo que le corresponde) | Listar tickets con filtros |
| GET | `/tickets/:id` | Autenticado | Ver el detalle de un ticket y su bitácora |
| POST | `/tickets` | Solicitante, Administrador | Levantar un ticket |
| PATCH | `/tickets/:id` | Solicitante, Administrador | Editar título o descripción (el Solicitante solo mientras está Abierto) |
| PATCH | `/tickets/:id/asignar` | Administrador | Asignar técnico y prioridad |
| PATCH | `/tickets/:id/estado` | Técnico, Administrador | Cambiar el estado según el flujo permitido |
| POST | `/tickets/:id/bitacora` | Autenticado | Registrar un diagnóstico (Técnico) o un comentario (Solicitante) |

### Códigos de respuesta

| Código | Cuándo se devuelve |
|---|---|
| 200 / 201 | Operación correcta / registro creado |
| 400 | Datos incompletos, mal formados o identificador inválido |
| 401 | Sin token, token inválido o vencido, cuenta desactivada o credenciales incorrectas |
| 403 | El rol no tiene permiso para la operación |
| 404 | El registro no existe |
| 409 | Conflicto con el estado actual: ticket duplicado, límite de carga o eliminación de un equipo con historial |
| 422 | Se incumple una regla del flujo: resolver sin diagnóstico, avanzar un ticket sin técnico, etc. |
| 500 | Error no controlado del servidor |

## 8. Reglas de negocio

| Regla | Comportamiento |
|---|---|
| Ticket activo | Un ticket está activo si su estado es **Abierto, Asignado o En Proceso** |
| Duplicados | No se abre un ticket para un equipo que ya tiene uno activo en la misma categoría (409, con el folio existente) |
| Límite de carga | No se asigna un ticket de prioridad **Alta o Crítica** a un técnico que ya tiene 3 tickets Alta o Crítica en Asignado o En Proceso, salvo autorización explícita del Administrador (409) |
| Resolución con diagnóstico | No se marca Resuelto ni Cerrado sin al menos un diagnóstico en la bitácora (422) |
| Flujo de estados | Un ticket nuevo no tiene técnico. Asignado y En Proceso exigen técnico; solo el técnico asignado marca Resuelto; el Administrador cierra únicamente tickets Resueltos y es el único que puede reabrirlos |
| Preventivo programado vs. iniciado | Una orden futura deja el equipo **Operativo**; pasa a **En Mantenimiento** solo cuando la orden entra a En Proceso, y vuelve a Operativo al resolverse |
| Preventivos vencidos | Si una orden activa rebasa su fecha límite, su prioridad sube automáticamente a Alta |
| Protección de equipos | Un equipo con tickets u órdenes activas no puede darse de baja; un equipo con cualquier historial no puede eliminarse (solo darse de baja lógica) |

## 9. Estructura del proyecto

```
pcdigital-helpdesk/
├── backend/
│   ├── src/
│   │   ├── app.js            # Ensamblado de Express e inyección de dependencias
│   │   ├── server.js         # Conexión a MongoDB y arranque de la API
│   │   ├── seed.js           # Datos de prueba
│   │   ├── config/           # Conexión a MongoDB
│   │   ├── models/           # Esquemas de Mongoose (estructura de la base)
│   │   ├── repositories/     # Acceso a datos
│   │   ├── services/         # Reglas de negocio
│   │   ├── controllers/      # Respuestas HTTP
│   │   ├── routes/           # Definición de rutas y roles
│   │   ├── middlewares/      # Autenticación JWT, roles y manejo de errores
│   │   └── postgres/         # Comparativa acotada con PostgreSQL y Sequelize
│   └── tests/                # Pruebas de la API
├── frontend/
│   └── src/
│       ├── api/              # Cliente HTTP con el token JWT
│       ├── context/          # Sesión y notificaciones
│       ├── components/       # Componentes reutilizables
│       ├── pages/            # Vistas: inicio de sesión, bandeja, detalle e inventario
│       └── utils/            # Funciones auxiliares
├── docker-compose.yml
└── .env.example
```

## 10. Funcionalidades por integrante

| Integrante | Funcionalidades que desarrolló y explica |
|---|---|
| Othon Lozano Vidal | Modelo de datos (5 esquemas de Mongoose) y persistencia; autenticación con bcrypt y JWT; middleware de roles y verificación de cuenta activa en cada petición; cierre automático de sesión ante 401 en el frontend; comparativa acotada con PostgreSQL y Sequelize |
| Naelson Paredes Sosa | Frontend en React (SPA, componentes, estado, filtros en tiempo real y `localStorage`); Proceso 1: levantamiento y asignación de tickets |
| Carlos Alberto Ureña Andrade | Arquitectura por capas con inyección de dependencias; reglas de negocio y flujo de estados; Proceso 2: bitácora y resolución; pruebas de la API |
| Raúl Hernández Huerta | Proceso 3: inventario, mantenimiento preventivo programado vs. iniciado, baja lógica y eliminación protegida; Docker y despliegue |

## 11. Limitaciones conocidas

- No se implementó la cancelación ni el aplazamiento de órdenes preventivas, ni el cálculo automático de la próxima fecha de mantenimiento.
- La alta de usuarios y categorías existe en la API, pero no tiene pantalla en el frontend.
- La edición de la descripción por el Solicitante existe en la API, pero no tiene pantalla en el frontend.
- Las notificaciones son internas de la aplicación: se obtienen consultando la API cada 8 segundos. No se envían correos.
- La subida de prioridad de los preventivos vencidos se ejecuta al consultar los tickets y no con una tarea programada.
- El folio se genera a partir del total de tickets más un sufijo aleatorio; con muchas altas simultáneas podría repetirse.
- La comparativa con PostgreSQL se limita a la entidad ActivoTI y a una medición por operación.
- La propuesta contemplaba pruebas de componentes de React, una prueba de extremo a extremo con Playwright y CI/CD con GitHub Actions; no se incluyen en esta versión.
- La publicación en Internet se hizo con un túnel temporal de Cloudflare; su dirección cambia en cada reinicio, por lo que la forma de evaluación es la ejecución local descrita arriba.

## 12. Declaración de uso de inteligencia artificial

Se utilizó **Claude (Anthropic)** como apoyo para revisar el código frente a la propuesta y la rúbrica, redactar este README, y proponer correcciones al flujo de estados de los tickets, la eliminación con `DELETE`, la verificación de cuenta activa en la autenticación y sus pruebas. Cada cambio fue revisado, ejecutado y comprendido por el integrante que lo integró al repositorio, quien es responsable de explicarlo.

[COMPLETAR: otros usos de herramientas de IA por parte del equipo, o declarar que no se usaron.]

## 13. Versión evaluada

La versión entregada se identifica con la etiqueta `entrega-final` del repositorio.
