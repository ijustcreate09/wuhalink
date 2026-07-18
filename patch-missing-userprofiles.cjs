const fs = require('fs');

let contentDisputes = fs.readFileSync('components/admin/DisputeResolution.tsx', 'utf8');
contentDisputes = contentDisputes.replace(/const \{ orders, logAdminAction, cancelOrder, showToast \} = useApp\(\);/, `const { orders, logAdminAction, cancelOrder, showToast, userProfiles } = useApp();`);
fs.writeFileSync('components/admin/DisputeResolution.tsx', contentDisputes);

let contentJob = fs.readFileSync('components/JobCard.tsx', 'utf8');
contentJob = contentJob.replace(/const \{ language \} = useApp\(\);/, `const { language, userProfiles } = useApp();`);
fs.writeFileSync('components/JobCard.tsx', contentJob);

let contentActive = fs.readFileSync('pages/ActiveJob.tsx', 'utf8');
contentActive = contentActive.replace(/showToast \} = useApp\(\);/, `showToast, userProfiles } = useApp();`);
fs.writeFileSync('pages/ActiveJob.tsx', contentActive);

