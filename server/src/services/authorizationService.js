const mongoose = require('mongoose');
const AppError = require('../utils/AppError');
const { ROLES } = require('../constants/domain');

function toIdString(val) {
  if (!val) return null;
  if (typeof val === 'object' && val._id) return String(val._id);
  return String(val);
}

/**
 * Returns deduplicated list of Kebele ID strings assigned to the user.
 */
function getEffectiveKebeleIds(user) {
  const ids = new Set();
  if (user?.kebeleId) {
    ids.add(toIdString(user.kebeleId));
  }
  if (Array.isArray(user?.kebeleIds)) {
    for (const id of user.kebeleIds) {
      if (id) ids.add(toIdString(id));
    }
  }
  return Array.from(ids);
}

/**
 * Verifies that an administrator has permission to act on targetKebeleId.
 * City admins have citywide authority; Kebele admins are strictly limited to assigned Kebeles.
 */
function assertKebeleScope(user, targetKebeleId) {
  if (!user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
  }

  if (user.role === ROLES.CITY_ADMIN) {
    return;
  }

  if (user.role === ROLES.KEBELE_ADMIN) {
    const allowedIds = getEffectiveKebeleIds(user);
    const targetId = toIdString(targetKebeleId);
    if (!targetId || !allowedIds.includes(targetId)) {
      throw new AppError(
        'Access denied: you are not authorized for this Kebele.',
        403,
        'KEBELE_SCOPE_DENIED'
      );
    }
    return;
  }

  throw new AppError(
    'Insufficient administrative permissions for Kebele scope.',
    403,
    'FORBIDDEN'
  );
}

/**
 * Builds the MongoDB filter enforcing role-based and Kebele-based query isolation.
 */
function buildComplaintScopeFilter(user, requestedFilters = {}) {
  if (!user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
  }

  const filter = {};

  switch (user.role) {
    case ROLES.CITIZEN: {
      filter.citizenId = user._id;
      break;
    }
    case ROLES.KEBELE_ADMIN: {
      const allowedIds = getEffectiveKebeleIds(user);
      if (allowedIds.length === 0) {
        throw new AppError(
          'No Kebele scope is assigned to this administrator account.',
          403,
          'KEBELE_SCOPE_DENIED'
        );
      }

      if (requestedFilters.kebeleId) {
        const reqKebeleId = toIdString(requestedFilters.kebeleId);
        if (!allowedIds.includes(reqKebeleId)) {
          throw new AppError(
            'Access denied: requested Kebele is outside your assigned scope.',
            403,
            'KEBELE_SCOPE_DENIED'
          );
        }
        filter.kebeleId = new mongoose.Types.ObjectId(reqKebeleId);
      } else {
        filter.kebeleId = {
          $in: allowedIds.map((id) => new mongoose.Types.ObjectId(id)),
        };
      }
      break;
    }
    case ROLES.DEPARTMENT_OFFICER: {
      filter.assignedTo = user._id;
      break;
    }
    case ROLES.CITY_ADMIN: {
      if (requestedFilters.kebeleId) {
        filter.kebeleId = new mongoose.Types.ObjectId(
          toIdString(requestedFilters.kebeleId)
        );
      }
      break;
    }
    case ROLES.SYSTEM_ADMIN:
    default: {
      throw new AppError(
        'System administrators do not have direct access to complaint records without approved support authorization.',
        403,
        'FORBIDDEN'
      );
    }
  }

  return filter;
}

/**
 * Enforces single-complaint ownership or administrative scope (IDOR protection).
 */
function assertComplaintAccess(user, complaint) {
  if (!user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
  }
  if (!complaint) {
    throw new AppError('Complaint not found.', 404, 'COMPLAINT_NOT_FOUND');
  }

  switch (user.role) {
    case ROLES.CITIZEN: {
      if (toIdString(complaint.citizenId) !== toIdString(user._id)) {
        throw new AppError(
          'Access denied: you may only access your own complaints.',
          403,
          'FORBIDDEN'
        );
      }
      return;
    }
    case ROLES.KEBELE_ADMIN: {
      const allowedIds = getEffectiveKebeleIds(user);
      if (!allowedIds.includes(toIdString(complaint.kebeleId))) {
        throw new AppError(
          'Access denied: complaint belongs to a different Kebele.',
          403,
          'KEBELE_SCOPE_DENIED'
        );
      }
      return;
    }
    case ROLES.DEPARTMENT_OFFICER: {
      if (toIdString(complaint.assignedTo) !== toIdString(user._id)) {
        throw new AppError(
          'Access denied: you may only view complaints assigned to you.',
          403,
          'FORBIDDEN'
        );
      }
      return;
    }
    case ROLES.CITY_ADMIN:
      return;
    case ROLES.SYSTEM_ADMIN:
    default:
      throw new AppError(
        'System administrators cannot access private complaint content.',
        403,
        'FORBIDDEN'
      );
  }
}

module.exports = {
  getEffectiveKebeleIds,
  assertKebeleScope,
  buildComplaintScopeFilter,
  assertComplaintAccess,
};
