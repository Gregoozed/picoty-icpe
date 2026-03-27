import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../index.js';

export interface DocumentAttributes {
  id: string;
  folderId: string;
  slotId: string | null;
  siteId: string;
  name: string;
  filename: string;
  mimeType: string;
  fileSize: number;
  storagePath: string;
  uploadedBy: string | null;
  testAssignmentId: string | null;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type DocumentCreationAttributes = Omit<DocumentAttributes, 'id' | 'createdAt' | 'updatedAt' | 'expiresAt'> & {
  id?: string;
  expiresAt?: Date | null;
};

export class Document extends Model<DocumentAttributes, DocumentCreationAttributes> implements DocumentAttributes {
  declare id: string;
  declare folderId: string;
  declare slotId: string | null;
  declare siteId: string;
  declare name: string;
  declare filename: string;
  declare mimeType: string;
  declare fileSize: number;
  declare storagePath: string;
  declare uploadedBy: string | null;
  declare testAssignmentId: string | null;
  declare expiresAt: Date | null;
  declare createdAt: Date;
  declare updatedAt: Date;
}

Document.init(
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
    slotId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    siteId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    filename: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    mimeType: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    fileSize: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    storagePath: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    uploadedBy: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    testAssignmentId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    expiresAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'Documents',
    timestamps: true,
  },
);
