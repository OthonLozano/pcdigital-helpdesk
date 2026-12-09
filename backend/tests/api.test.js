// Carlos
// Suite de pruebas automatizadas de backend usando inyeccion de dependencias para validar reglas, roles y errores HTTP.
import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { crearApp } from '../src/app.js';

process.env.JWT_SECRET = 'Recuerdame123_jwt_test';

function crearEntornoPrueba() {
  const estado = {
    usuarios: [],
    categorias: [],
    activos: [],
    tickets: [],
    bitacora: []
  };

  const hash = bcrypt.hashSync('Recuerdame123', 4);
  const idAdmin = new mongoose.Types.ObjectId();
  const idTecnico = new mongoose.Types.ObjectId();
  const idSolicitante = new mongoose.Types.ObjectId();
  const idCatRed = new mongoose.Types.ObjectId();
  const idCatPrev = new mongoose.Types.ObjectId();
  const idActivo = new mongoose.Types.ObjectId();

  estado.usuarios.push(
    { _id: idAdmin, nombre: 'Raul', apellidos: 'Admin', correo: 'admin@test.mx', passwordHash: hash, rol: 'Admin', departamento: 'Sistemas', activo: true },
    { _id: idTecnico, nombre: 'Carlos', apellidos: 'Tecnico', correo: 'tec@test.mx', passwordHash: hash, rol: 'Tecnico', departamento: 'Soporte', activo: true },
    { _id: idSolicitante, nombre: 'Ana', apellidos: 'Gomez', correo: 'ana@test.mx', passwordHash: hash, rol: 'Solicitante', departamento: 'Ventas', activo: true }
  );

  estado.categorias.push(
    { _id: idCatRed, nombre: 'Red y Conectividad', descripcion: 'Red', prioridadBase: 'Alta', tiempoRespuestaHoras: 4, activo: true },
    { _id: idCatPrev, nombre: 'Mantenimiento Preventivo', descripcion: 'Preventivo', prioridadBase: 'Media', tiempoRespuestaHoras: 48, activo: true }
  );

  estado.activos.push({
    _id: idActivo,
    codigoInventario: 'PCD-PC-014',
    nombreEquipo: 'Dell Optiplex 7090',
    tipo: 'Desktop',
    marca: 'Dell',
    numeroSerie: 'MX-984512-DL',
    sucursal: 'Veracruz',
    estadoOperativo: 'Operativo',
    periodicidadMant: 180,
    idUsuarioResguardo: idSolicitante
  });

  const poblarActivo = (a) => {
    if (!a) return null;
    const u = estado.usuarios.find((x) => String(x._id) === String(a.idUsuarioResguardo));
    return { ...a, idUsuarioResguardo: u || { _id: a.idUsuarioResguardo } };
  };

  const poblarTicket = (t) => {
    if (!t) return null;
    return {
      ...t,
      idSolicitante: estado.usuarios.find((x) => String(x._id) === String(t.idSolicitante)) || { _id: t.idSolicitante },
      idTecnico: t.idTecnico ? estado.usuarios.find((x) => String(x._id) === String(t.idTecnico)) || { _id: t.idTecnico } : null,
      idActivoTI: poblarActivo(estado.activos.find((x) => String(x._id) === String(t.idActivoTI))),
      idCategoria: estado.categorias.find((x) => String(x._id) === String(t.idCategoria)) || { _id: t.idCategoria }
    };
  };

  const usuarioRepo = {
    buscarPorCorreo: async (correo) => estado.usuarios.find((u) => u.correo === correo.toLowerCase().trim()) || null,
    buscarPorId: async (id) => estado.usuarios.find((u) => String(u._id) === String(id)) || null,
    listar: async (filtro = {}) => estado.usuarios.filter((u) => (!filtro.rol || u.rol === filtro.rol) && u.activo),
    crear: async (datos) => {
      const nuevo = { _id: new mongoose.Types.ObjectId(), ...datos };
      estado.usuarios.push(nuevo);
      return nuevo;
    },
    actualizarPorId: async (id, cambios) => {
      const u = estado.usuarios.find((x) => String(x._id) === String(id));
      if (!u) return null;
      Object.assign(u, cambios);
      return u;
    }
  };

  const categoriaRepo = {
    listar: async () => estado.categorias.filter((c) => c.activo),
    buscarPorId: async (id) => estado.categorias.find((c) => String(c._id) === String(id)) || null,
    buscarPorNombre: async (nombre) => estado.categorias.find((c) => c.nombre.toLowerCase() === nombre.toLowerCase()) || null,
    crear: async (datos) => {
      const c = { _id: new mongoose.Types.ObjectId(), activo: true, ...datos };
      estado.categorias.push(c);
      return c;
    }
  };

  const activoRepo = {
    listar: async (filtro = {}) =>
      estado.activos
        .filter((a) => (!filtro.idUsuarioResguardo || String(a.idUsuarioResguardo) === String(filtro.idUsuarioResguardo)))
        .map(poblarActivo),
    buscarPorId: async (id) => poblarActivo(estado.activos.find((a) => String(a._id) === String(id))),
    crear: async (datos) => {
      const a = { _id: new mongoose.Types.ObjectId(), ...datos };
      estado.activos.push(a);
      return poblarActivo(a);
    },
    actualizarPorId: async (id, cambios) => {
      const a = estado.activos.find((x) => String(x._id) === String(id));
      if (!a) return null;
      Object.assign(a, cambios);
      return poblarActivo(a);
    }
  };

  const ESTADOS_ACTIVOS = ['Abierto', 'Asignado', 'En Proceso'];

  const ticketRepo = {
    listar: async (filtro = {}) =>
      estado.tickets
        .filter((t) => {
          if (filtro.idSolicitante && String(t.idSolicitante) !== String(filtro.idSolicitante)) return false;
          if (filtro.idTecnico && String(t.idTecnico) !== String(filtro.idTecnico)) return false;
          if (filtro.idActivoTI && String(t.idActivoTI) !== String(filtro.idActivoTI)) return false;
          if (filtro.estado && t.estado !== filtro.estado) return false;
          return true;
        })
        .map(poblarTicket),
    buscarPorId: async (id) => poblarTicket(estado.tickets.find((t) => String(t._id) === String(id))),
    buscarDuplicadoActivo: async (idAct, idCat) =>
      estado.tickets.find(
        (t) =>
          String(t.idActivoTI) === String(idAct) &&
          String(t.idCategoria) === String(idCat) &&
          ESTADOS_ACTIVOS.includes(t.estado)
      ) || null,
    buscarPreventivoActivo: async (idAct) =>
      estado.tickets.find(
        (t) =>
          String(t.idActivoTI) === String(idAct) &&
          t.tipoTicket === 'Preventivo' &&
          ESTADOS_ACTIVOS.includes(t.estado)
      ) || null,
    contarActivosPorEquipo: async (idAct) =>
      estado.tickets.filter((t) => String(t.idActivoTI) === String(idAct) && ESTADOS_ACTIVOS.includes(t.estado)).length,
    contarCargaAltaCriticaTecnico: async (idTec, excluirId) =>
      estado.tickets.filter(
        (t) =>
          String(t.idTecnico) === String(idTec) &&
          ['Alta', 'Critica'].includes(t.prioridad) &&
          ['Asignado', 'En Proceso'].includes(t.estado) &&
          (!excluirId || String(t._id) !== String(excluirId))
      ).length,
    contarTotal: async () => estado.tickets.length,
    escalarPreventivosVencidos: async () => {},
    crear: async (datos) => {
      const t = { _id: new mongoose.Types.ObjectId(), fechaCreacion: new Date(), ...datos };
      estado.tickets.push(t);
      return poblarTicket(t);
    },
    actualizarPorId: async (id, cambios) => {
      const t = estado.tickets.find((x) => String(x._id) === String(id));
      if (!t) return null;
      Object.assign(t, cambios);
      return poblarTicket(t);
    }
  };

  const bitacoraRepo = {
    listarPorTicket: async (idTicket) => estado.bitacora.filter((b) => String(b.idTicket) === String(idTicket)),
    contarDiagnosticos: async (idTicket) =>
      estado.bitacora.filter((b) => String(b.idTicket) === String(idTicket) && b.tipoEntrada === 'Diagnostico').length,
    crear: async (datos) => {
      const b = { _id: new mongoose.Types.ObjectId(), fechaRegistro: new Date(), ...datos };
      estado.bitacora.push(b);
      return b;
    }
  };

  const app = crearApp({ usuarioRepo, categoriaRepo, activoRepo, ticketRepo, bitacoraRepo });
  return {
    app,
    ids: {
      admin: idAdmin.toString(),
      tecnico: idTecnico.toString(),
      solicitante: idSolicitante.toString(),
      catRed: idCatRed.toString(),
      catPrev: idCatPrev.toString(),
      activo: idActivo.toString()
    }
  };
}

async function loginComo(app, correo) {
  const res = await request(app).post('/api/auth/login').send({ correo, password: 'Recuerdame123' });
  return res.body.token;
}

describe('API PcDigital HelpDesk & Asset Control', () => {
  let app;
  let ids;

  beforeEach(() => {
    const entorno = crearEntornoPrueba();
    app = entorno.app;
    ids = entorno.ids;
  });

  it('1. Operacion valida: crea ticket en estado Abierto sin tecnico asignado (201)', async () => {
    const token = await loginComo(app, 'ana@test.mx');
    const res = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${token}`)
      .send({
        titulo: 'Sin acceso a internet en equipo de ventas',
        descripcion: 'No obtiene direccion IP desde esta mañana.',
        idActivoTI: ids.activo,
        idCategoria: ids.catRed
      });

    expect(res.status).toBe(201);
    expect(res.body.ticket.estado).toBe('Abierto');
    expect(res.body.ticket.idTecnico).toBeNull();
  });

  it('2. Observaciones Dra: bloquea duplicados en Abierto, Asignado y En Proceso (409)', async () => {
    const tokenSol = await loginComo(app, 'ana@test.mx');
    const tokenAdmin = await loginComo(app, 'admin@test.mx');
    const tokenTec = await loginComo(app, 'tec@test.mx');

    const creado = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${tokenSol}`)
      .send({
        titulo: 'Sin internet',
        descripcion: 'Falla de red',
        idActivoTI: ids.activo,
        idCategoria: ids.catRed
      });
    const ticketId = creado.body.ticket._id;

    // Duplicado estando Abierto
    const dup1 = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${tokenSol}`)
      .send({ titulo: 'Otro reporte', descripcion: 'Misma falla', idActivoTI: ids.activo, idCategoria: ids.catRed });
    expect(dup1.status).toBe(409);

    // Admin asigna tecnico -> pasa a Asignado -> debe seguir bloqueando duplicado
    await request(app)
      .patch(`/api/tickets/${ticketId}/asignar`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ idTecnico: ids.tecnico });

    const dup2 = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${tokenSol}`)
      .send({ titulo: 'Reporte estando asignado', descripcion: 'Misma falla', idActivoTI: ids.activo, idCategoria: ids.catRed });
    expect(dup2.status).toBe(409);

    // Tecnico pasa a En Proceso -> debe seguir bloqueando duplicado
    await request(app)
      .patch(`/api/tickets/${ticketId}/estado`)
      .set('Authorization', `Bearer ${tokenTec}`)
      .send({ estado: 'En Proceso' });

    const dup3 = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${tokenSol}`)
      .send({ titulo: 'Reporte en proceso', descripcion: 'Misma falla', idActivoTI: ids.activo, idCategoria: ids.catRed });
    expect(dup3.status).toBe(409);
  });

  it('3. Regla de negocio: impide pasar a Resuelto sin diagnostico (422) y permite tras registrarlo (200)', async () => {
    const tokenSol = await loginComo(app, 'ana@test.mx');
    const tokenAdmin = await loginComo(app, 'admin@test.mx');
    const tokenTec = await loginComo(app, 'tec@test.mx');

    const creado = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${tokenSol}`)
      .send({ titulo: 'Falla red', descripcion: 'Cable dañado', idActivoTI: ids.activo, idCategoria: ids.catRed });
    const ticketId = creado.body.ticket._id;

    await request(app)
      .patch(`/api/tickets/${ticketId}/asignar`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ idTecnico: ids.tecnico });

    const sinDiag = await request(app)
      .patch(`/api/tickets/${ticketId}/estado`)
      .set('Authorization', `Bearer ${tokenTec}`)
      .send({ estado: 'Resuelto' });
    expect(sinDiag.status).toBe(422);

    const bit = await request(app)
      .post(`/api/tickets/${ticketId}/bitacora`)
      .set('Authorization', `Bearer ${tokenTec}`)
      .send({ diagnostico: 'Conector RJ45 dañado', accionRealizada: 'Se reemplazo patch cord' });
    expect(bit.status).toBe(201);

    const resuelto = await request(app)
      .patch(`/api/tickets/${ticketId}/estado`)
      .set('Authorization', `Bearer ${tokenTec}`)
      .send({ estado: 'Resuelto' });
    expect(resuelto.status).toBe(200);
    expect(resuelto.body.ticket.estado).toBe('Resuelto');
    expect(resuelto.body.ticket.fechaResolucion).toBeTruthy();
  });

  it('4. Seguridad y validacion: 401 sin token, 403 si Solicitante intenta baja y 400 con datos incompletos', async () => {
    const sinToken = await request(app).get('/api/tickets');
    expect(sinToken.status).toBe(401);

    const tokenSol = await loginComo(app, 'ana@test.mx');
    const prohibido = await request(app)
      .patch(`/api/activos/${ids.activo}/baja`)
      .set('Authorization', `Bearer ${tokenSol}`)
      .send({ motivoBaja: 'Intento sin permiso' });
    expect(prohibido.status).toBe(403);

    const tokenAdmin = await loginComo(app, 'admin@test.mx');
    const invalido = await request(app)
      .post('/api/activos')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ codigoInventario: '' });
    expect(invalido.status).toBe(400);
  });

  it('5. Preventivo programado mantiene Operativo hasta iniciar y bloquea baja logica mientras siga activo (409)', async () => {
    const tokenAdmin = await loginComo(app, 'admin@test.mx');
    const tokenTec = await loginComo(app, 'tec@test.mx');

    const prev = await request(app)
      .post(`/api/activos/${ids.activo}/preventivo`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({
        descripcion: 'Limpieza fisica y revision de disco',
        idTecnico: ids.tecnico,
        fechaLimite: '2026-12-20',
        iniciarInmediato: false
      });

    expect(prev.status).toBe(201);
    expect(prev.body.activo.estadoOperativo).toBe('Operativo');

    // Intento de baja mientras el preventivo esta Asignado -> bloqueado 409
    const bajaBloqueada = await request(app)
      .patch(`/api/activos/${ids.activo}/baja`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ motivoBaja: 'Retiro anticipado' });
    expect(bajaBloqueada.status).toBe(409);

    // Al pasar el preventivo a En Proceso, el equipo cambia a En Mantenimiento
    await request(app)
      .patch(`/api/tickets/${prev.body.orden._id}/estado`)
      .set('Authorization', `Bearer ${tokenTec}`)
      .send({ estado: 'En Proceso' });

    const detalle = await request(app)
      .get(`/api/activos/${ids.activo}`)
      .set('Authorization', `Bearer ${tokenAdmin}`);
    expect(detalle.body.activo.estadoOperativo).toBe('En Mantenimiento');
  });
});
