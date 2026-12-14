export function getRoleHomePath(role) {
  switch (role) {
    case 'citizen':
      return '/citizen/dashboard';
    case 'kebele_admin':
      return '/kebele/dashboard';
    case 'department_officer':
      return '/officer/dashboard';
    case 'city_admin':
      return '/city/dashboard';
    case 'system_admin':
      return '/system/dashboard';
    default:
      return '/';
  }
}

export function getComplaintDetailPath(role, complaintId) {
  switch (role) {
    case 'kebele_admin':
      return `/kebele/complaints/${complaintId}`;
    case 'department_officer':
      return `/officer/cases/${complaintId}`;
    case 'city_admin':
      return `/city/complaints/${complaintId}`;
    case 'citizen':
    default:
      return `/citizen/complaints/${complaintId}`;
  }
}
