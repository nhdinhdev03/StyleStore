import { useMemo } from 'react';

const ALL_ASSIGNABLE_ROLES = ['USER', 'MANAGER', 'SUPPLIER', 'STAFF', 'SELLER', 'SUPPORT', 'MARKETING'];

export const useAvailableRoles = (existingRoles) => {
  const availableRoles = useMemo(() => {
    const existingRoleNames = (existingRoles || []).map((role) => role.name);
    return ALL_ASSIGNABLE_ROLES.filter((role) => !existingRoleNames.includes(role));
  }, [existingRoles]);

  return availableRoles;
};
