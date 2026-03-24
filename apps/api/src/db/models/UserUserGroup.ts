import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../index.js';

export interface UserUserGroupAttributes {
  userId: string;
  groupId: string;
}

export class UserUserGroup extends Model<UserUserGroupAttributes> implements UserUserGroupAttributes {
  declare userId: string;
  declare groupId: string;
}

UserUserGroup.init(
  {
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
    },
    groupId: {
      type: DataTypes.UUID,
      allowNull: false,
      primaryKey: true,
    },
  },
  {
    sequelize,
    tableName: 'UserUserGroups',
    timestamps: true,
  },
);
