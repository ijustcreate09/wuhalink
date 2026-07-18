const fs = require('fs');
let code = fs.readFileSync('./pages/DriverDashboard.tsx', 'utf8');

code = code.replace(
  '  const handleAcceptJob = (id: string) => {',
  '  const handleAcceptJob = (id: string) => {\n    if (user?.approvalStatus === "PENDING" || user?.status === "PENDING_APPROVAL") {\n      showToast("Your account is pending admin approval. You cannot accept jobs yet.", "error");\n      return;\n    }'
);

fs.writeFileSync('./pages/DriverDashboard.tsx', code);
