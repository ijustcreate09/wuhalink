const fs = require('fs');
let content = fs.readFileSync('components/admin/OrderTable.tsx', 'utf8');

content = content.replace(/const { orders } = useApp\(\);/, `const { orders, userProfiles } = useApp();`);
content = content.replace(/const \[userProfiles, setUserProfiles\] = React\.useState<Record<string, any>>\(\{\}\);\n\n    React\.useEffect\(\(\) => \{\n    setUserProfiles\(JSON\.parse\(localStorage\.getItem\('user_profiles'\) \|\| '\{\}'\)\);\n  \}, \[orders\]\);/, ``);

fs.writeFileSync('components/admin/OrderTable.tsx', content);

let contentDisputes = fs.readFileSync('components/admin/DisputeResolution.tsx', 'utf8');
contentDisputes = contentDisputes.replace(/const { orders, adminForceStatus, showToast } = useApp\(\);/, `const { orders, adminForceStatus, showToast, userProfiles } = useApp();`);
contentDisputes = contentDisputes.replace(/const profiles = JSON\.parse\(localStorage\.getItem\('user_profiles'\) \|\| '\{\}'\);/g, `const profiles = userProfiles;`);
fs.writeFileSync('components/admin/DisputeResolution.tsx', contentDisputes);

let contentJob = fs.readFileSync('components/JobCard.tsx', 'utf8');
contentJob = contentJob.replace(/const { user } = useApp\(\);/, `const { user, userProfiles } = useApp();`);
contentJob = contentJob.replace(/const profiles = JSON\.parse\(localStorage\.getItem\('user_profiles'\) \|\| '\{\}'\);/g, `const profiles = userProfiles;`);
fs.writeFileSync('components/JobCard.tsx', contentJob);

let contentActive = fs.readFileSync('pages/ActiveJob.tsx', 'utf8');
contentActive = contentActive.replace(/const { orders, user, adminForceStatus, activeJobId, setActiveJobId, showToast } = useApp\(\);/, `const { orders, user, adminForceStatus, activeJobId, setActiveJobId, showToast, userProfiles } = useApp();`);
contentActive = contentActive.replace(/const profiles = JSON\.parse\(localStorage\.getItem\('user_profiles'\) \|\| '\{\}'\);/g, `const profiles = userProfiles;`);
fs.writeFileSync('pages/ActiveJob.tsx', contentActive);

