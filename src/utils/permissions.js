export const isAdmin = user => Array.isArray(user?.authorities) && user.authorities.includes('ROLE_SUPER_ADMIN');
export const can = (user, ...required) => !!user && (isAdmin(user) || required.every(p => user.authorities?.includes(p)));
export const routeAllowed = (user, requirement = {}) => !!user && (!requirement.admin || isAdmin(user)) && can(user, ...(requirement.permissions || []));
