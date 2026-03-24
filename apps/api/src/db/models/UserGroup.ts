import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../index.js';

export interface UserGroupAttributes {
  id: string;
  slug: string;
  label: string;
  source: 'local' | 'external';
}

export class UserGroup extends Model<UserGroupAttributes> implements UserGroupAttributes {
  declare id: string;
  declare slug: string;
  declare label: string;
  declare source: 'local' | 'external';
}

UserGroup.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    slug: {
      type: DataTypes.STRING(80),
      allowNull: false,
      unique: true,
    },
    label: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    source: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'local',
    },
  },
  {
    sequelize,
    tableName: 'UserGroups',
    timestamps: true,
  },
);
