import { DataTypes, Model, type Optional } from 'sequelize';
import { sequelize } from '../index.js';

export interface SupplyRequestAttributes {
  id: string;
  siteId: string;
  userId: string;
  product: string;
  quantity: number;
  requestedDate: string;
  status: 'pending' | 'processed';
  processedAt: Date | null;
  processedBy: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

type SupplyRequestCreation = Optional<SupplyRequestAttributes, 'id' | 'status' | 'processedAt' | 'processedBy' | 'notes' | 'createdAt' | 'updatedAt'>;

export class SupplyRequest extends Model<SupplyRequestAttributes, SupplyRequestCreation> implements SupplyRequestAttributes {
  declare id: string;
  declare siteId: string;
  declare userId: string;
  declare product: string;
  declare quantity: number;
  declare requestedDate: string;
  declare status: 'pending' | 'processed';
  declare processedAt: Date | null;
  declare processedBy: string | null;
  declare notes: string | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

SupplyRequest.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    siteId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    product: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    requestedDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'pending',
    },
    processedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    processedBy: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'SupplyRequests',
    timestamps: true,
  },
);
