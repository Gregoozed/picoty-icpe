import { DataTypes, Model, type Optional } from 'sequelize';
import { sequelize } from '../index.js';

export interface AuditLogAttributes {
  id: string;
  userId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  details: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: Date;
}

type AuditLogCreation = Optional<AuditLogAttributes, 'id' | 'userId' | 'entityId' | 'details' | 'ipAddress' | 'createdAt'>;

export class AuditLog extends Model<AuditLogAttributes, AuditLogCreation> implements AuditLogAttributes {
  declare id: string;
  declare userId: string | null;
  declare action: string;
  declare entityType: string;
  declare entityId: string | null;
  declare details: Record<string, unknown> | null;
  declare ipAddress: string | null;
  declare createdAt: Date;
}

AuditLog.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    action: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    entityType: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    entityId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    details: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    ipAddress: {
      type: DataTypes.STRING(45),
      allowNull: true,
    },
    createdAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'AuditLogs',
    timestamps: true,
    updatedAt: false,
  },
);
