import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../index.js';

export interface DocumentSlotAttributes {
  id: string;
  folderId: string;
  name: string;
  slotType: string;
  orderIndex: number;
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type DocumentSlotCreationAttributes = Omit<DocumentSlotAttributes, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: string;
};

export class DocumentSlot extends Model<DocumentSlotAttributes, DocumentSlotCreationAttributes> implements DocumentSlotAttributes {
  declare id: string;
  declare folderId: string;
  declare name: string;
  declare slotType: string;
  declare orderIndex: number;
  declare isSystem: boolean;
  declare createdAt: Date;
  declare updatedAt: Date;

  // Associations
  declare documents?: any[];
}

DocumentSlot.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    folderId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    slotType: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'generique',
    },
    orderIndex: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    isSystem: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'DocumentSlots',
    timestamps: true,
  },
);
