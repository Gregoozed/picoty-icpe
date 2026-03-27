import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../index.js';

export interface SiteAttributes {
  id: string;
  dhycaId: string;
  name: string;
  address: string | null;
  region: string | null;
  latitude: number | null;
  longitude: number | null;
  operatingMode: 'standard' | '24h';
  energyTypes: string[];
  applicableRubriques: string[];
  entityId: string | null;
  lastDhycaSync: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type SiteCreationAttributes = Omit<SiteAttributes, 'id' | 'createdAt' | 'updatedAt' | 'lastDhycaSync' | 'latitude' | 'longitude' | 'entityId'> & {
  id?: string;
  lastDhycaSync?: Date | null;
  latitude?: number | null;
  longitude?: number | null;
  entityId?: string | null;
};

export class Site extends Model<SiteAttributes, SiteCreationAttributes> implements SiteAttributes {
  declare id: string;
  declare dhycaId: string;
  declare name: string;
  declare address: string | null;
  declare region: string | null;
  declare latitude: number | null;
  declare longitude: number | null;
  declare operatingMode: 'standard' | '24h';
  declare energyTypes: string[];
  declare applicableRubriques: string[];
  declare entityId: string | null;
  declare lastDhycaSync: Date | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Site.init(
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
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    region: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    latitude: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    longitude: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    operatingMode: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'standard',
    },
    energyTypes: {
      type: DataTypes.JSON,
      allowNull: false,
    },
    applicableRubriques: {
      type: DataTypes.JSON,
      allowNull: false,
    },
    entityId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    lastDhycaSync: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'Sites',
    timestamps: true,
  },
);
