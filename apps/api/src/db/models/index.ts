export { User } from './User.js';
export { Site } from './Site.js';
export { Equipment } from './Equipment.js';
export { TestDefinition } from './TestDefinition.js';
export { TestAssignment } from './TestAssignment.js';
export { UserSite } from './UserSite.js';
export { Notification } from './Notification.js';
export { SyncLog } from './SyncLog.js';
export { TestQuestion } from './TestQuestion.js';
export { TestResponse } from './TestResponse.js';
export { DocumentFolder } from './DocumentFolder.js';
export { DocumentSlot } from './DocumentSlot.js';
export { Document } from './Document.js';
export { Entity } from './Entity.js';
export { AuditLog } from './AuditLog.js';
export { SupplyRequest } from './SupplyRequest.js';

import { User } from './User.js';
import { Site } from './Site.js';
import { Equipment } from './Equipment.js';
import { TestDefinition } from './TestDefinition.js';
import { TestAssignment } from './TestAssignment.js';
import { UserSite } from './UserSite.js';
import { TestQuestion } from './TestQuestion.js';
import { TestResponse } from './TestResponse.js';
import { DocumentFolder } from './DocumentFolder.js';
import { DocumentSlot } from './DocumentSlot.js';
import { Document } from './Document.js';
import { Entity } from './Entity.js';
import { AuditLog } from './AuditLog.js';
import { SupplyRequest } from './SupplyRequest.js';

// ─── Associations ───────────────────────────────────────────────────

// User <-> Site (many-to-many via UserSite)
User.belongsToMany(Site, { through: UserSite, foreignKey: 'userId', otherKey: 'siteId', as: 'sites' });
Site.belongsToMany(User, { through: UserSite, foreignKey: 'siteId', otherKey: 'userId', as: 'users' });

// Site -> Equipment (one-to-many)
Site.hasMany(Equipment, { foreignKey: 'siteId', as: 'equipments' });
Equipment.belongsTo(Site, { foreignKey: 'siteId', as: 'site' });

// Site -> TestAssignment (one-to-many)
Site.hasMany(TestAssignment, { foreignKey: 'siteId', as: 'testAssignments' });
TestAssignment.belongsTo(Site, { foreignKey: 'siteId', as: 'site' });

// TestDefinition -> TestAssignment (one-to-many)
TestDefinition.hasMany(TestAssignment, { foreignKey: 'testDefinitionId', as: 'assignments' });
TestAssignment.belongsTo(TestDefinition, { foreignKey: 'testDefinitionId', as: 'testDefinition' });

// TestDefinition -> TestQuestion (one-to-many)
TestDefinition.hasMany(TestQuestion, { foreignKey: 'testDefinitionId', as: 'questions' });
TestQuestion.belongsTo(TestDefinition, { foreignKey: 'testDefinitionId', as: 'testDefinition' });

// TestAssignment -> TestResponse (one-to-many)
TestAssignment.hasMany(TestResponse, { foreignKey: 'testAssignmentId', as: 'responses' });
TestResponse.belongsTo(TestAssignment, { foreignKey: 'testAssignmentId', as: 'testAssignment' });

// TestQuestion -> TestResponse (one-to-many)
TestQuestion.hasMany(TestResponse, { foreignKey: 'testQuestionId', as: 'responses' });
TestResponse.belongsTo(TestQuestion, { foreignKey: 'testQuestionId', as: 'question' });

// UserSite associations
UserSite.belongsTo(User, { foreignKey: 'userId' });
UserSite.belongsTo(Site, { foreignKey: 'siteId' });

// TestAssignment -> User (completedBy)
TestAssignment.belongsTo(User, { foreignKey: 'completedBy', as: 'completedByUser' });

// DocumentFolder (self-referencing tree)
Site.hasMany(DocumentFolder, { foreignKey: 'siteId', as: 'folders' });
DocumentFolder.belongsTo(Site, { foreignKey: 'siteId', as: 'site' });
DocumentFolder.hasMany(DocumentFolder, { foreignKey: 'parentId', as: 'children' });
DocumentFolder.belongsTo(DocumentFolder, { foreignKey: 'parentId', as: 'parent' });

// DocumentSlot
DocumentFolder.hasMany(DocumentSlot, { foreignKey: 'folderId', as: 'slots' });
DocumentSlot.belongsTo(DocumentFolder, { foreignKey: 'folderId', as: 'folder' });

// Document
DocumentFolder.hasMany(Document, { foreignKey: 'folderId', as: 'documents' });
Document.belongsTo(DocumentFolder, { foreignKey: 'folderId', as: 'folder' });
DocumentSlot.hasMany(Document, { foreignKey: 'slotId', as: 'documents' });
Document.belongsTo(DocumentSlot, { foreignKey: 'slotId', as: 'slot' });
Site.hasMany(Document, { foreignKey: 'siteId', as: 'documents' });
Document.belongsTo(Site, { foreignKey: 'siteId', as: 'site' });

// User -> Entity (many-to-one)
Entity.hasMany(User, { foreignKey: 'entityId', as: 'users' });
User.belongsTo(Entity, { foreignKey: 'entityId', as: 'entity' });

// Site -> Entity (many-to-one)
Entity.hasMany(Site, { foreignKey: 'entityId', as: 'sites' });
Site.belongsTo(Entity, { foreignKey: 'entityId', as: 'entity' });

// AuditLog -> User
User.hasMany(AuditLog, { foreignKey: 'userId', as: 'auditLogs' });
AuditLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// SupplyRequest -> Site, User
Site.hasMany(SupplyRequest, { foreignKey: 'siteId', as: 'supplyRequests' });
SupplyRequest.belongsTo(Site, { foreignKey: 'siteId', as: 'site' });
User.hasMany(SupplyRequest, { foreignKey: 'userId', as: 'supplyRequests' });
SupplyRequest.belongsTo(User, { foreignKey: 'userId', as: 'user' });
