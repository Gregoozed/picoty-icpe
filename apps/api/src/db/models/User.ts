import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../index.js';

export interface UserAttributes {
  id: string;
  email: string;
  name: string;
  role: 'station_manager' | 'icpe_admin' | 'super_admin';
  authType: 'pinguin_sso' | 'local';
  passwordHash: string | null;
  notificationPrefs: Record<string, unknown> | null;
  isActive: boolean;
  lastLogin: Date | null;
  entityId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type UserCreationAttributes = Omit<UserAttributes, 'id' | 'createdAt' | 'updatedAt' | 'isActive' | 'lastLogin'> & {
  id?: string;
  isActive?: boolean;
  lastLogin?: Date | null;
};

export class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
  declare id: string;
  declare email: string;
  declare name: string;
  declare role: 'station_manager' | 'icpe_admin' | 'super_admin';
  declare authType: 'pinguin_sso' | 'local';
  declare passwordHash: string | null;
  declare notificationPrefs: Record<string, unknown> | null;
  declare isActive: boolean;
  declare lastLogin: Date | null;
  declare entityId: string | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

User.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    role: {
      type: DataTypes.STRING(30),
      allowNull: false,
      defaultValue: 'station_manager',
    },
    authType: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'local',
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    notificationPrefs: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    lastLogin: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    entityId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'Users',
    timestamps: true,
  },
);
