import { DataTypes, Model, type Optional } from 'sequelize';
import { sequelize } from '../index.js';

export interface SyncLogAttributes {
  id: string;
  syncType: 'full' | 'delta' | 'manual';
  status: 'success' | 'partial' | 'failed';
  sitesUpdated: number;
  equipmentsUpdated: number;
  errors: unknown | null;
  startedAt: Date;
  completedAt: Date | null;
}

type SyncLogCreation = Optional<SyncLogAttributes, 'id' | 'sitesUpdated' | 'equipmentsUpdated' | 'errors' | 'completedAt'>;

export class SyncLog extends Model<SyncLogAttributes, SyncLogCreation> implements SyncLogAttributes {
  declare id: string;
  declare syncType: 'full' | 'delta' | 'manual';
  declare status: 'success' | 'partial' | 'failed';
  declare sitesUpdated: number;
  declare equipmentsUpdated: number;
  declare errors: unknown | null;
  declare startedAt: Date;
  declare completedAt: Date | null;
}

SyncLog.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    syncType: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    sitesUpdated: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    equipmentsUpdated: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    errors: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    startedAt: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'SyncLogs',
    timestamps: true,
  },
);
