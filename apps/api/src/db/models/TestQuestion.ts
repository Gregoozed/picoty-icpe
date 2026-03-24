import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../index.js';

export interface TestQuestionAttributes {
  id: string;
  testDefinitionId: string;
  label: string;
  expectedAnswer: string;
  orderIndex: number;
  createdAt: Date;
  updatedAt: Date;
}

export type TestQuestionCreationAttributes = Omit<TestQuestionAttributes, 'id' | 'createdAt' | 'updatedAt'> & {
  id?: string;
};

export class TestQuestion extends Model<TestQuestionAttributes, TestQuestionCreationAttributes> implements TestQuestionAttributes {
  declare id: string;
  declare testDefinitionId: string;
  declare label: string;
  declare expectedAnswer: string;
  declare orderIndex: number;
  declare createdAt: Date;
  declare updatedAt: Date;
}

TestQuestion.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    testDefinitionId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    label: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    expectedAnswer: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    orderIndex: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'TestQuestions',
    timestamps: true,
  },
);
