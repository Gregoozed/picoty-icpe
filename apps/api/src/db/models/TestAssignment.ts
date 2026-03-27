import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../index.js';

export interface TestAssignmentAttributes {
  id: string;
  siteId: string;
  testDefinitionId: string;
  periodStart: Date;
  periodEnd: Date;
  dueDate: Date;
  status: 'pending' | 'pending_review' | 'completed_ok' | 'completed_nok' | 'overdue';
  completedAt: Date | null;
  completedBy: string | null;
  controlDate: Date | null;
  isConform: boolean | null;
  comment: string | null;
  attachments: unknown[] | null;
  documentUrl: string | null;
  reviewedBy: string | null;
  reviewedAt: Date | null;
  archivedAt: Date | null;
  archivedReason: string | null;
  replayOfId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export type TestAssignmentCreationAttributes = Omit<TestAssignmentAttributes, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'completedAt' | 'completedBy' | 'controlDate' | 'isConform' | 'comment' | 'attachments' | 'documentUrl' | 'reviewedBy' | 'reviewedAt' | 'archivedAt' | 'archivedReason' | 'replayOfId'> & {
  id?: string;
  status?: string;
  completedAt?: Date | null;
  completedBy?: string | null;
  controlDate?: Date | null;
  isConform?: boolean | null;
  comment?: string | null;
  attachments?: unknown[] | null;
  documentUrl?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: Date | null;
  archivedAt?: Date | null;
  archivedReason?: string | null;
  replayOfId?: string | null;
};

export class TestAssignment extends Model<TestAssignmentAttributes, TestAssignmentCreationAttributes> implements TestAssignmentAttributes {
  declare id: string;
  declare siteId: string;
  declare testDefinitionId: string;
  declare periodStart: Date;
  declare periodEnd: Date;
  declare dueDate: Date;
  declare status: 'pending' | 'pending_review' | 'completed_ok' | 'completed_nok' | 'overdue';
  declare completedAt: Date | null;
  declare completedBy: string | null;
  declare controlDate: Date | null;
  declare isConform: boolean | null;
  declare comment: string | null;
  declare attachments: unknown[] | null;
  declare documentUrl: string | null;
  declare reviewedBy: string | null;
  declare reviewedAt: Date | null;
  declare archivedAt: Date | null;
  declare archivedReason: string | null;
  declare replayOfId: string | null;
  declare createdAt: Date;
  declare updatedAt: Date;

  // Associations loaded via include
  declare testDefinition?: { name: string; frequency: string; procedure: string | null };
  declare site?: { id: string; name: string };
}

TestAssignment.init(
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
    testDefinitionId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    periodStart: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    periodEnd: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    dueDate: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: 'pending',
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    completedBy: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    controlDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    isConform: {
      type: DataTypes.BOOLEAN,
      allowNull: true,
    },
    comment: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    attachments: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    documentUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
    },
    reviewedBy: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    reviewedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    archivedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    archivedReason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    replayOfId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE,
  },
  {
    sequelize,
    tableName: 'TestAssignments',
    timestamps: true,
  },
);
