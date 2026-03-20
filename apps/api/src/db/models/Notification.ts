import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../index.js';

export interface NotificationAttributes {
  id: string;
  userId: string;
  type: string;
  subject: string;
  body: string;
  status: 'pending' | 'sent' | 'failed';
  retryCount: number;
  sentAt: Date | null;
  createdAt: Date;
}

export class Notification extends Model<NotificationAttributes> implements NotificationAttributes {
  declare id: string;
  declare userId: string;
  declare type: string;
  declare subject: string;
  declare body: string;
  declare status: 'pending' | 'sent' | 'failed';
  declare retryCount: number;
  declare sentAt: Date | null;
  declare createdAt: Date;
}

Notification.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    type: {
      type: DataTypes.STRING(30),
      allowNull: false,
    },
    subject: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    body: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'pending',
    },
    retryCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    sentAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    createdAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'Notifications',
    timestamps: true,
    updatedAt: false,
  },
);
