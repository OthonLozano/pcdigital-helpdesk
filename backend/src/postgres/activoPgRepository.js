// othon
// Implementación alternativa del repositorio de ActivoTI usando PostgreSQL y el ORM Sequelize para la comparativa acotada.
const { Sequelize, DataTypes } = require('sequelize');

function crearActivoPgRepository(pgUri) {
  const sequelize = new Sequelize(pgUri, {
    dialect: 'postgres',
    logging: false
  });

  const ActivoTIPg = sequelize.define(
    'ActivoTIPg',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      codigoInventario: { type: DataTypes.STRING(40), allowNull: false, unique: true },
      nombreEquipo: { type: DataTypes.STRING(120), allowNull: false },
      tipo: { type: DataTypes.STRING(50), allowNull: false },
      marca: { type: DataTypes.STRING(50), allowNull: false },
      numeroSerie: { type: DataTypes.STRING(80), allowNull: false, unique: true },
      sucursal: { type: DataTypes.STRING(60), allowNull: false, defaultValue: 'Veracruz' },
      estadoOperativo: {
        type: DataTypes.ENUM('Operativo', 'En Mantenimiento', 'Baja'),
        allowNull: false,
        defaultValue: 'Operativo'
      },
      periodicidadMant: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 180 },
      motivoBaja: { type: DataTypes.STRING(200), allowNull: true }
    },
    {
      tableName: 'activos_ti_comparativa',
      timestamps: true
    }
  );

  return {
    sequelize,
    ActivoTIPg,
    async inicializar() {
      await sequelize.authenticate();
      await sequelize.sync({ force: true });
    },
    async crear(datos) {
      const fila = await ActivoTIPg.create(datos);
      return fila.toJSON();
    },
    async listar(filtro = {}) {
      const filas = await ActivoTIPg.findAll({ where: filtro, order: [['codigoInventario', 'ASC']] });
      return filas.map((f) => f.toJSON());
    },
    async actualizarPorId(id, cambios) {
      await ActivoTIPg.update(cambios, { where: { id } });
      const actualizado = await ActivoTIPg.findByPk(id);
      return actualizado ? actualizado.toJSON() : null;
    },
    async cerrar() {
      await sequelize.close();
    }
  };
}

module.exports = { crearActivoPgRepository };
