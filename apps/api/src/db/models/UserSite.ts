import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../index.js';

export interface UserSiteAttributes {
  userId: string;
  siteId: string;
  role: 'operator' | 'manager';
}

export class UserSite extends Model<UserSiteAttributes> implements UserSiteAttributes {
  declare userId: string;
  declare siteId: string;
  declare role: 'operator' | 'manager';
}

UserSite.init(
  {
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
    },
    siteId: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
    },
    role: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'operator',
    },
  },
  {
    sequelize,
    tableName: 'UserSites',
    timestamps: true,
  },
);
