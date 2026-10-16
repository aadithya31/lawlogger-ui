// Single source of truth for role permissions. UI and route guards both read from here.

export const ROLES = {
  ASSOCIATE: 'Associate',
  SENIOR: 'Senior Associate',
  MP: 'Managing Partner',
  ADMIN: 'Technical Admin',
};

export const ROLE_LIST = [ROLES.ASSOCIATE, ROLES.SENIOR, ROLES.MP, ROLES.ADMIN];

export const ROLE_CODE = {
  [ROLES.ASSOCIATE]: 'ASC',
  [ROLES.SENIOR]: 'SNR',
  [ROLES.MP]: 'MP',
  [ROLES.ADMIN]: 'ADM',
};

const A = ROLES.ASSOCIATE, S = ROLES.SENIOR, M = ROLES.MP, T = ROLES.ADMIN;

const MATRIX = {
  'case.viewAll': [M, T],
  'case.create': [S, M, T],
  'case.editDirect': [S, M, T], // finalize without approval
  'case.editViaApproval': [A],
  'case.requestAssociate': [S],
  'case.manageTeam': [M, T],
  'case.requestDelete': [T], // MP explicitly has NO delete access
  'users.manage': [M, T],
  'users.deactivate': [M, T],
  'notifications.console': [M, T],
  'audit.view': [M, T],
  'requests.view': [A, S, M, T],
};

export const can = (role, action) => !!role && (MATRIX[action] || []).includes(role);

// Which roles can decide a given request type.
export const APPROVERS = {
  EDIT: [S, M, T],
  ASSIGN: [M],
  DELETE: [M],
  ACTIVATION: [M, T],
};

export const canDecide = (role, request, caseObj = null, userId = null) => {
  if (!role || !request) return false;
  if (!(APPROVERS[request.type] || []).includes(role)) return false;
  if (role === S && request.type === 'EDIT' && caseObj && userId) {
    return (caseObj.team?.seniorIds || []).includes(userId);
  }
  return true;
};
