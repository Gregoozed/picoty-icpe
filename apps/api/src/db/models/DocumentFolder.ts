import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../index.js';

export interface DocumentFolderAttributes {
  id: string;
  siteId: string;
  parentId: string | null;
  name: string;
  slug: string;
  orderIndex: number;
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type DocumentFolderCreationAttributes = Omit<DocumentFolderAttributes, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: string;
};

export class DocumentFolder extends Model<DocumentFolderAttributes, DocumentFolderCreationAttributes> implements DocumentFolderAttributes {
  declare id: string;
  declare siteId: string;
  declare parentId: string | null;
  declare name: string;
  declare slug: string;
  declare orderIndex: number;
  declare isSystem: boolean;
  declare createdAt: Date;
  declare updatedAt: Date;

  // Associations
  declare children?: DocumentFolder[];
  declare documents?: any[];
}

DocumentFolder.init(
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
    parentId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    slug: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    orderIndex: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    isSystem: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'DocumentFolders',
    timestamps: true,
  },
);
