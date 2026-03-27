import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../index.js';

export interface EntityAttributes {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}

export type EntityCreationAttributes = Omit<EntityAttributes, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: string;
};

export class Entity extends Model<EntityAttributes, EntityCreationAttributes> implements EntityAttributes {
  declare id: string;
  declare name: string;
  declare slug: string;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Entity.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'Entities',
    timestamps: true,
  },
);
