export { User } from './User.js';
export { Site } from './Site.js';
export { Equipment } from './Equipment.js';
export { TestDefinition } from './TestDefinition.js';
export { TestAssignment } from './TestAssignment.js';
export { UserSite } from './UserSite.js';
export { Notification } from './Notification.js';
export { SyncLog } from './SyncLog.js';

import { User } from './User.js';
import { Site } from './Site.js';
import { Equipment } from './Equipment.js';
import { TestDefinition } from './TestDefinition.js';
import { TestAssignment } from './TestAssignment.js';
import { UserSite } from './UserSite.js';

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

// UserSite associations
UserSite.belongsTo(User, { foreignKey: 'userId' });
UserSite.belongsTo(Site, { foreignKey: 'siteId' });
