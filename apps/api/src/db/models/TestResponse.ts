import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../index.js';

export interface TestResponseAttributes {
  id: string;
  testAssignmentId: string;
  testQuestionId: string;
  answer: string;
  isConform: boolean;
  note: string | null;
  attachmentUrl: string | null;
  adminNote: string | null;
  isUnsatisfactory: boolean;
  createdAt: Date;
}

export type TestResponseCreationAttributes = Omit<TestResponseAttributes, 'id' | 'createdAt' | 'adminNote' | 'isUnsatisfactory'> & {
  id?: string;
  adminNote?: string | null;
  isUnsatisfactory?: boolean;
};

export class TestResponse extends Model<TestResponseAttributes, TestResponseCreationAttributes> implements TestResponseAttributes {
  declare id: string;
  declare testAssignmentId: string;
  declare testQuestionId: string;
  declare answer: string;
  declare isConform: boolean;
  declare note: string | null;
  declare attachmentUrl: string | null;
  declare adminNote: string | null;
  declare isUnsatisfactory: boolean;
  declare createdAt: Date;

  // Associations loaded via include
  declare question?: { label: string; expectedAnswer: string; orderIndex: number };
}

TestResponse.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    testAssignmentId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    testQuestionId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    answer: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    isConform: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
    },
    note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    attachmentUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    adminNote: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    isUnsatisfactory: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    createdAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'TestResponses',
    timestamps: true,
    updatedAt: false,
  },
);
