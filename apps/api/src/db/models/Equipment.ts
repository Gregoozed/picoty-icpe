import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../index.js';

export interface EquipmentAttributes {
  id: string;
  dhycaId: string;
  siteId: string;
  type: string;
  label: string | null;
  characteristics: Record<string, unknown>;
  installDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type EquipmentCreationAttributes = Omit<EquipmentAttributes, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: string;
};

export class Equipment extends Model<EquipmentAttributes, EquipmentCreationAttributes> implements EquipmentAttributes {
  declare id: string;
  declare dhycaId: string;
  declare siteId: string;
  declare type: string;
  declare label: string | null;
  declare characteristics: Record<string, unknown>;
  declare installDate: Date | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Equipment.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    dhycaId: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    siteId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    type: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    label: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    characteristics: {
      type: DataTypes.JSON,
      allowNull: false,
    },
    installDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'Equipments',
    timestamps: true,
  },
);
