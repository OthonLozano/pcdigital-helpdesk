# PcDigital HelpDesk & Asset Control

Aplicación web (SPA) para centralizar el soporte técnico interno y el control de activos de TI en **PCDIGITAL COM MX, SA DE CV**. Cada ticket, correctivo o preventivo, queda vinculado con el historial del equipo correspondiente.

| Dato | Valor |
|---|---|
| Experiencia educativa | Programación de Sistemas Basados en Web (2026-2) |
| Institución | Facultad de Ingeniería Eléctrica y Electrónica, Universidad Veracruzana |
| Facilitadora | Mtra. Yadira Fleitas Toranzo |
| Equipo | Equipo 4 |

### Integrantes

| Integrante | Matrícula |
|---|---|
| Raúl Hernández Huerta | S21020227 |
| Othon Lozano Vidal | S22019632 |
| Naelson Paredes Sosa | S22022109 |
| Carlos Alberto Ureña Andrade | S22002224 |

---

## 1. Problema y objetivo

En PcDigital, las fallas de cómputo, red y software interno se reportan por correo o en persona, aproximadamente cada 30 a 60 minutos. Esto provoca interrupciones constantes al área de Sistemas, pérdida de reportes, ausencia de una priorización objetiva y falta de historial por equipo.

**Objetivo:** concentrar los reportes en una bandeja única con folios y estados rastreables, distribuir el trabajo entre los técnicos con reglas de carga, conservar una bitácora de diagnósticos y vincular cada falla con el inventario de equipos, incluidos sus mantenimientos preventivos.

### Usuarios

| Rol | Descripción |
|---|---|
| Solicitante | Personal administrativo y comercial que reporta fallas de los equipos bajo su resguardo. |
| Técnico | Personal de Sistemas que diagnostica y resuelve los tickets que tiene asignados. |
| Administrador | Jefatura de TI: asigna técnicos, administra el inventario, programa preventivos y cierra o reabre tickets. |

### Procesos principales

| Proceso | Descripción |
|---|---|
| 1. Levantamiento y asignación | El Solicitante registra una falla de uno de sus equipos; el Administrador asigna un técnico. |
| 2. Diagnóstico y resolución | El técnico registra diagnósticos en la bitácora y marca el ticket como Resuelto; el Administrador lo cierra o lo reabre. |
| 3. Inventario y mantenimiento preventivo | Control de equipos (Operativo, En Mantenimiento, Baja), cálculo de la próxima fecha preventiva y detección de equipos vencidos, órdenes preventivas que el Administrador puede posponer o cancelar, historial por equipo, baja lógica protegida y eliminación de registros sin historial. |

### Alcance

- **Ampliaciones opcionales no incluidas:** correo electrónico automático, panel de métricas mensuales y archivos adjuntos.
- **Fuera del proyecto:** control remoto de equipos, chat en tiempo real y gestión de compras con proveedores.

---

## 2. Tecnologías y arquitectura

| Capa | Tecnología |
|---|---|
| Frontend | React 19 (SPA) con Vite y React Router |
| Backend | Node.js con Express 5 |
| Base de datos principal | MongoDB con Mongoose |
| Comparativa acotada | PostgreSQL 16 con Sequelize (solo para el script de comparación) |
| Autenticación | Contraseñas con hash bcrypt y token JWT en el encabezado `Authorization: Bearer` |
| Pruebas | Vitest y Supertest (API) |
| Contenedores (opcional) | Docker y Docker Compose |

El backend está organizado por capas: **Rutas → Controladores → Servicios (reglas de negocio) → Repositorios (acceso a datos) → Modelos**. Las dependencias se inyectan desde `backend/src/app.js`. Gracias a esto, las pruebas sustituyen los repositorios de MongoDB por repositorios en memoria, y la comparativa usa un repositorio alternativo en PostgreSQL sin modificar rutas ni reglas de negocio.

```text
pcdigital-helpdesk/
├── .env.example                 # Variables para Docker Compose
├── docker-compose.yml           # MongoDB, PostgreSQL, backend y frontend en contenedores
├── README.md
├── backend/
│   ├── .env.example             # Variables para ejecutar el backend con Node.js
│   ├── src/
│   │   ├── app.js               # Ensamblado de Express e inyección de dependencias
│   │   ├── server.js            # Conexión a MongoDB y arranque de la API
│   │   ├── seed.js              # Datos de prueba
│   │   ├── config/db.js         # Conexión de Mongoose
│   │   ├── models/              # Esquemas de Mongoose (estructura de la base)
│   │   ├── repositories/        # Acceso a datos
│   │   ├── services/            # Reglas de negocio
│   │   ├── controllers/         # Respuestas HTTP
│   │   ├── routes/index.js      # Rutas y roles permitidos
│   │   ├── middlewares/         # Autenticación JWT, roles y manejo de errores
│   │   └── postgres/            # Comparativa acotada con PostgreSQL y Sequelize
│   └── tests/api.test.js        # Pruebas de la API
└── frontend/
    ├── nginx.conf               # Sirve la SPA y redirige /api al backend (Docker)
    └── src/
        ├── App.jsx              # Rutas de la SPA protegidas por sesión
        ├── api/client.js        # Cliente fetch con token Bearer y manejo de errores
        ├── context/             # AuthContext y NotificacionesContext
        ├── components/          # Navbar, ResumenTickets, BotonCopiarCodigo, PopoverFichaEquipo, CentroNotificaciones
        ├── pages/               # LoginPage, TicketsPage, TicketDetallePage, InventarioPage
        └── utils/ayudantes.js   # Funciones auxiliares
```

---

## 3. Modelo de datos

La estructura de la base está definida en los esquemas de Mongoose de `backend/src/models/`: tipos de dato, campos obligatorios, valores permitidos, índices únicos y referencias. MongoDB crea las colecciones al insertar el primer documento.

| Entidad (colección) | Campos principales | Relaciones |
|---|---|---|
| Usuario (`usuarios`) | nombre, apellidos, correo (único), passwordHash, rol (Solicitante, Tecnico, Admin), departamento, activo | Resguarda N equipos; solicita o atiende N tickets; escribe N registros de bitácora |
| ActivoTI (`activotis`) | codigoInventario (único), nombreEquipo, tipo, marca, numeroSerie (único), sucursal, estadoOperativo, fechaUltimoMant, periodicidadMant, motivoBaja, idUsuarioResguardo | Pertenece a 1 usuario; acumula N tickets en su historial |
| CategoriaIncidencia (`categoriaincidencias`) | nombre (único), descripcion, prioridadBase, tiempoRespuestaHoras, activo | Clasifica N tickets |
| Ticket (`tickets`) | folio (único), titulo, descripcion, tipoTicket (Correctivo, Preventivo), estado (Abierto, Asignado, En Proceso, Resuelto, Cerrado; Cancelado solo para órdenes preventivas), prioridad, fechaCreacion, fechaLimite, fechaResolucion, idSolicitante, idTecnico, idActivoTI, idCategoria | Pertenece a 1 solicitante, 0 o 1 técnico, 1 equipo y 1 categoría; tiene N registros de bitácora |
| BitacoraSeguimiento (`bitacoraseguimientos`) | idTicket, idAutor, tipoEntrada (Diagnostico, Comentario), fechaRegistro, diagnostico, accionRealizada | Pertenece a 1 ticket y a 1 usuario autor |

```mermaid
erDiagram
    USUARIO ||--o{ ACTIVO_TI : resguarda
    USUARIO ||--o{ TICKET : "solicita / atiende"
    ACTIVO_TI ||--o{ TICKET : "historial"
    CATEGORIA_INCIDENCIA ||--o{ TICKET : clasifica
    TICKET ||--o{ BITACORA_SEGUIMIENTO : registra
    USUARIO ||--o{ BITACORA_SEGUIMIENTO : escribe
```

Las órdenes de mantenimiento preventivo se guardan como `Ticket` con `tipoTicket: Preventivo`, por lo que comparten estados y bitácora con los tickets correctivos.

---

## 4. Requisitos

- Node.js 22 LTS o superior, con npm (probado con Node.js 22 y 24).
- Git.
- Una de estas dos opciones para MongoDB:
  - **MongoDB Community Server 7 o superior instalado localmente** (no requiere Docker).
  - **Docker Desktop**, que levanta MongoDB y PostgreSQL en contenedores.

---

## 5. Instalación y preparación de la base de datos

```bash
git clone https://github.com/OthonLozano/PcDigital-HelpDesk-Asset-Control-.git
cd PcDigital-HelpDesk-Asset-Control-
```

Los **datos de prueba** se cargan con `backend/src/seed.js`. **El script borra las colecciones y las vuelve a llenar.** Inserta 5 usuarios (1 Administrador, 2 Técnicos y 2 Solicitantes), 4 categorías, 4 equipos, 2 tickets y 1 registro de bitácora.

### Opción A: MongoDB instalado localmente (sin Docker)

**1. Encender MongoDB.** En una terminal que debe quedar abierta mientras se usa el sistema:

```bash
mkdir -p ~/data/db
mongod --dbpath ~/data/db
```

Si MongoDB se instaló como servicio (por ejemplo, con Homebrew en macOS o con el instalador de Windows), basta con iniciar el servicio. Para comprobar que responde:

```bash
mongosh --eval "db.runCommand({ ping: 1 })"   # debe mostrar { ok: 1 }
```

**2. Crear `backend/.env`** con este contenido. Una instalación local de MongoDB no tiene autenticación por defecto, por lo que la cadena de conexión no lleva usuario ni contraseña. `PG_URI` se deja vacía porque solo la usa la comparativa con PostgreSQL.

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

### Opción B: con Docker

```bash
cp .env.example .env                      # en PowerShell: Copy-Item .env.example .env
cp backend/.env.example backend/.env
```

Cambie `JWT_SECRET` y las contraseñas en ambos archivos. La contraseña de `MONGO_URI` en `backend/.env` debe coincidir con `MONGO_PASSWORD` del `.env` de la raíz. Después:

```bash
docker compose up -d mongodb postgres
cd backend
npm install
npm run seed
```

### Variables de entorno de `backend/.env`

| Variable | Descripción |
|---|---|
| `PORT` | Puerto de la API (4000 por defecto) |
| `JWT_SECRET` | Clave con la que se firman los tokens JWT |
| `MONGO_URI` | Cadena de conexión a MongoDB |
| `PG_URI` | Cadena de conexión a PostgreSQL (solo para la comparativa) |

### Cuentas de prueba

Todas usan la contraseña `Recuerdame123`. Son datos ficticios para desarrollo y evaluación.

| Rol | Correo |
|---|---|
| Administrador | admin@pcdigital.com.mx |
| Técnico | tecnico1@pcdigital.com.mx |
| Técnico | tecnico2@pcdigital.com.mx |
| Solicitante | ana.gomez@pcdigital.com.mx |
| Solicitante | luis.perez@pcdigital.com.mx |

---

## 6. Ejecución

Con MongoDB encendido, use dos terminales:

```bash
# Terminal 1: API
cd backend
npm run dev

# Terminal 2: frontend
cd frontend
npm install
npm run dev
```

El frontend no requiere `.env`: si no encuentra configuración, se conecta a `http://localhost:4000/api`.

**Sistema completo en contenedores (opcional):**

```bash
docker compose up -d --build
docker compose exec backend node src/seed.js
```

### Direcciones locales

| Servicio | Ejecución con Node.js | Docker Compose |
|---|---|---|
| Frontend | http://localhost:5173 | http://localhost:8080 |
| API | http://localhost:4000/api | http://localhost:8080/api (Nginx la redirige a la API) |
| Estado de la API | http://localhost:4000/api/health | http://localhost:8080/api/health |
| MongoDB | localhost:27017 | localhost:27017 |

Para consultar los datos se puede usar MongoDB Compass (conexión `mongodb://localhost:27017`, base `pcdigital_helpdesk`) o `mongosh pcdigital_helpdesk`.

### Problemas frecuentes

| Mensaje | Causa | Solución |
|---|---|---|
| `ECONNREFUSED 127.0.0.1:27017` | MongoDB no está encendido | Inicie `mongod` (opción A, paso 1) |
| `Authentication failed` | `MONGO_URI` incluye usuario y contraseña, pero MongoDB local no usa autenticación | Use `mongodb://localhost:27017/pcdigital_helpdesk` |
| `No se encontró la variable de entorno MONGO_URI` | No existe `backend/.env` o el comando se ejecutó fuera de `backend` | Cree el archivo y ejecute los comandos dentro de `backend` |
| `EADDRINUSE` en el puerto 4000 o 5173 | El puerto ya está en uso | Cierre la otra ejecución o cambie `PORT` |
| "Failed to fetch" al iniciar sesión | La API no está encendida | Ejecute `npm run dev` en `backend` |

---

## 7. Rutas de la API

Todas las rutas usan el prefijo `/api`. Excepto `health`, `register` y `login`, todas requieren el encabezado `Authorization: Bearer <token>`. Los permisos se verifican en el servidor; la interfaz solo oculta las opciones que el rol no puede usar.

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
| GET | `/activos` | Autenticado (el Solicitante solo ve sus equipos) | Listar equipos con su próxima fecha preventiva; `?mantenimiento=vencido` devuelve solo los vencidos |
| GET | `/activos/:id` | Autenticado | Ver la ficha y el historial de tickets de un equipo |
| POST | `/activos` | Administrador | Registrar un equipo |
| PATCH | `/activos/:id` | Administrador, Técnico | Actualizar datos del equipo |
| POST | `/activos/:id/preventivo` | Administrador | Programar o iniciar una orden de mantenimiento preventivo |
| PATCH | `/activos/:id/baja` | Administrador | Baja lógica (se conserva el historial) |
| DELETE | `/activos/:id` | Administrador | Eliminar un equipo registrado por error; se rechaza si tiene historial |
| PATCH | `/preventivos/:id/posponer` | Administrador | Posponer una orden preventiva que no ha iniciado a una fecha posterior (requiere motivo) |
| PATCH | `/preventivos/:id/cancelar` | Administrador | Cancelar una orden preventiva activa (requiere motivo) |

### Tickets y bitácora (Procesos 1 y 2)

| Método | Ruta | Rol | Propósito |
|---|---|---|---|
| GET | `/tickets` | Autenticado (cada rol ve lo que le corresponde) | Listar tickets con filtros |
| GET | `/tickets/:id` | Autenticado | Ver el detalle de un ticket, su equipo y su bitácora |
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
| 409 | Conflicto con el estado actual: ticket duplicado, límite de carga, baja o eliminación de un equipo con tickets |
| 422 | Se incumple una regla del flujo: resolver sin diagnóstico, avanzar un ticket sin técnico, etc. |
| 500 | Error no controlado del servidor |

---

## 8. Reglas de negocio

| Regla | Comportamiento | Código |
|---|---|---|
| Ticket activo | Un ticket está activo si su estado es **Abierto, Asignado o En Proceso** | — |
| Duplicados | No se abre un ticket para un equipo que ya tiene uno activo en la misma categoría; la respuesta indica el folio existente | 409 |
| Ticket sin técnico | Un ticket nuevo nace en Abierto con `idTecnico: null` hasta que el Administrador lo asigna | 201 |
| Límite de carga | No se asigna un ticket de prioridad **Alta o Crítica** a un técnico que ya tiene 3 tickets Alta o Crítica en Asignado o En Proceso, salvo autorización explícita del Administrador | 409 |
| Flujo de estados | Asignado y En Proceso exigen técnico; solo el técnico asignado marca Resuelto; el Administrador cierra únicamente tickets Resueltos y es el único que puede reabrirlos | 422 / 403 |
| Resolución con diagnóstico | No se marca Resuelto ni Cerrado sin al menos un diagnóstico en la bitácora; en Resuelto o Cerrado, Técnico y Solicitante ya no pueden agregar registros | 422 / 409 |
| Preventivo programado vs. iniciado | Una orden futura deja el equipo **Operativo**; pasa a **En Mantenimiento** solo cuando la orden entra a En Proceso, y vuelve a Operativo al resolverse | — |
| Preventivos vencidos | Si una orden activa rebasa su fecha límite, su prioridad sube automáticamente a Alta | — |
| Próxima fecha preventiva | Se calcula como la fecha del último mantenimiento (o la de alta, si nunca ha tenido uno) más la periodicidad del equipo en días. Si ya pasó, el equipo aparece como **vencido** en el inventario. Al resolverse una orden preventiva se actualiza la fecha del último mantenimiento y, con ella, la próxima | — |
| Posponer o cancelar una orden | Solo el Administrador, siempre con motivo, que queda en la bitácora. Solo se pospone una orden que no ha iniciado (Abierto o Asignado) y a una fecha posterior a la actual. Una orden cancelada pasa a **Cancelado**, deja de contar como activa y, si el equipo estaba En Mantenimiento, vuelve a Operativo. La prioridad no se modifica al posponer | 403 / 409 / 422 |
| Protección de equipos | Un equipo con tickets u órdenes activas no puede darse de baja; un equipo con cualquier historial no puede eliminarse, solo darse de baja lógica | 409 |

---

## 9. Pruebas automatizadas

```bash
cd backend
npm test
```

Son 14 pruebas de la API con Vitest y Supertest. No requieren base de datos: inyectan repositorios en memoria en `crearApp()`. Cubren:

- Alta de ticket sin técnico (201) y bloqueo de duplicados en Abierto, Asignado y En Proceso (409).
- Resolución condicionada a diagnóstico (422).
- Acceso sin token (401), sin permiso (403) y datos incompletos (400).
- Preventivo programado vs. iniciado y bloqueo de la baja lógica (409).
- Flujo de estados: el Administrador no avanza tickets sin técnico (422), no resuelve (403) y solo cierra tickets resueltos.
- Límite de carga de Alta o Crítica (409) y autorización de sobrecarga (200).
- Eliminación de un equipo sin historial (200), sin permiso (403), inexistente (404) y con historial (409).
- Contraseña incorrecta (401) y token de un usuario dado de baja (401).
- Próxima fecha preventiva y filtro de equipos vencidos.
- Posponer una orden: solo el Administrador (403), a una fecha posterior (422) y sin haber iniciado (422).
- Cancelar una orden: motivo obligatorio (400), equipo de vuelta a Operativo, sin cambios posteriores (409) y baja lógica permitida después. No se cancelan tickets correctivos (422).

---

## 10. Comparativa acotada: MongoDB (Mongoose) vs. PostgreSQL (Sequelize)

El sistema no se duplica en dos motores: la aplicación completa opera sobre MongoDB. Para comparar, se implementó un repositorio alternativo de la entidad **ActivoTI** en `backend/src/postgres/activoPgRepository.js`, con PostgreSQL y Sequelize, que respeta la misma interfaz que el repositorio de MongoDB.

El script `backend/src/postgres/comparativaPg.js` ejecuta las mismas tres operaciones en ambos motores (crear un equipo, consultarlo por código y aplicarle la baja lógica) y muestra el tiempo de cada una en milisegundos. Requiere MongoDB y PostgreSQL activos y haber ejecutado `npm run seed`:

```bash
cd backend
npm run compare:pg
```

| Criterio | MongoDB + Mongoose | PostgreSQL + Sequelize |
|---|---|---|
| Modelo de datos | Documentos JSON; se corresponde directamente con los objetos que maneja Express | Tablas con columnas y tipos definidos en la base |
| Estructura | El esquema lo valida Mongoose en la aplicación; agregar campos no requiere migraciones | El esquema lo valida la base; los cambios requieren migraciones |
| Relaciones | Referencias por `ObjectId` que se resuelven con `populate` | Llaves foráneas con integridad referencial garantizada por la base |
| Consultas | Filtros en formato de objeto (`find`, `countDocuments`) | SQL generado por el ORM (`findAll`, `where`) |

**Elección final:** se mantiene MongoDB con Mongoose como base principal por su correspondencia directa con los objetos JSON de Express y la flexibilidad para evolucionar la bitácora y los tickets sin migraciones. La separación por repositorios permitió implementar la alternativa en PostgreSQL sin tocar rutas ni reglas de negocio.

---

## 11. Funcionalidades por integrante

| Integrante | Funcionalidades que desarrolló y explica |
|---|---|
| Othon Lozano Vidal | Modelo de datos (5 esquemas de Mongoose) y persistencia; autenticación con bcrypt y JWT; middleware de roles y verificación de cuenta activa en cada petición; cierre automático de sesión ante 401 en el frontend; comparativa acotada con PostgreSQL y Sequelize |
| Naelson Paredes Sosa | Frontend en React (SPA, componentes, estado, filtros en tiempo real y `localStorage`); Proceso 1: levantamiento y asignación de tickets |
| Carlos Alberto Ureña Andrade | API REST por capas con inyección de dependencias; reglas de negocio y flujo de estados; Proceso 2: bitácora y resolución; pruebas de la API |
| Raúl Hernández Huerta | Proceso 3: inventario, mantenimiento preventivo programado vs. iniciado, próxima fecha preventiva y equipos vencidos, aplazamiento y cancelación de órdenes, baja lógica y eliminación protegida; Docker y despliegue |

---

## 12. Limitaciones conocidas y pendientes

- La alta de usuarios y categorías existe en la API, pero no tiene pantalla en el frontend.
- La edición de la descripción por el Solicitante existe en la API, pero no tiene pantalla en el frontend.
- Las notificaciones son internas de la aplicación: se obtienen consultando la API cada 8 segundos. No se envían correos.
- La subida de prioridad de los preventivos vencidos se ejecuta al consultar los tickets y no con una tarea programada.
- El folio se genera a partir del total de tickets más un sufijo aleatorio; con muchas altas simultáneas podría repetirse.
- La comparativa con PostgreSQL se limita a la entidad ActivoTI y a una medición por operación.
- La propuesta contemplaba pruebas de componentes de React, una prueba de extremo a extremo con Playwright y CI/CD con GitHub Actions; no se incluyen en esta versión.
- La publicación en Internet se hizo con un túnel temporal de Cloudflare cuya dirección cambia en cada reinicio; la forma de evaluación es la ejecución local descrita en este documento.

---

## 13. Declaración de uso de inteligencia artificial

El equipo utilizó herramientas de inteligencia artificial como apoyo durante el desarrollo, en las siguientes tareas:

| Herramienta | Uso |
|---|---|
| Claude (Anthropic) | Revisión del código frente a la propuesta y la rúbrica; redacción y unificación de este README; propuesta de correcciones al flujo de estados de los tickets, la eliminación con `DELETE`, la verificación de cuenta activa y el cierre de sesión ante 401, las funciones faltantes del Proceso 3 (próxima fecha preventiva, equipos vencidos, aplazamiento y cancelación de órdenes), y sus pruebas. |
| Google Gemini | Consultas puntuales de infraestructura y despliegue (Docker, Nginx, Cloudflare Tunnels, Tailscale y configuración de red en Ubuntu Server); separación de variables en `.env` y `.env.example`; comandos de Git; ajustes visuales para dispositivos móviles y borrador inicial del README. |

La IA propuso código, comandos, configuraciones y texto. El equipo decidió qué aplicar, verificó cada cambio en ejecución y realizó la administración del servidor y la prueba de las conexiones externas. Cada integrante es responsable de comprender y explicar el código que presenta.

---

## 14. Versión evaluada

La versión entregada se identifica con la etiqueta `entrega-final` del repositorio.