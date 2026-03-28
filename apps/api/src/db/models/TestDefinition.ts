import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../index.js';

export interface TestDefinitionAttributes {
  id: string;
  name: string;
  description: string | null;
  frequency: 'weekly' | 'monthly' | 'annual';
  startDate: string | null;
  procedure: string | null;
  expectedResponses: Record<string, unknown> | null;
  rules: Record<string, unknown>;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type TestDefinitionCreationAttributes = Omit<TestDefinitionAttributes, 'id' | 'createdAt' | 'updatedAt' | 'isActive' | 'startDate'> & {
  id?: string;
  isActive?: boolean;
  startDate?: string | null;
};

export class TestDefinition extends Model<TestDefinitionAttributes, TestDefinitionCreationAttributes> implements TestDefinitionAttributes {
  declare id: string;
  declare name: string;
  declare description: string | null;
  declare frequency: 'weekly' | 'monthly' | 'annual';
  declare startDate: string | null;
  declare procedure: string | null;
  declare expectedResponses: Record<string, unknown> | null;
  declare rules: Record<string, unknown>;
  declare isActive: boolean;
  declare createdAt: Date;
  declare updatedAt: Date;
}

TestDefinition.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    frequency: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    startDate: {
      type: DataTypes.DATEONLY,
      allowNull: true,
    },
    procedure: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    expectedResponses: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    rules: {
      type: DataTypes.JSON,
      allowNull: false,
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'TestDefinitions',
    timestamps: true,
  },
);
