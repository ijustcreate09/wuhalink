const fs = require('fs');
let content = fs.readFileSync('components/admin/OrderTable.tsx', 'utf8');

content = content.replace(/const \[userProfiles, setUserProfiles\] = React\.useState<Record<string, any>>\(\{\}\);\n\n    React\.useEffect\(\(\) => \{\n    setUserProfiles\(JSON\.parse\(localStorage\.getItem\('user_profiles'\) \|\| '\{\}'\)\);\n  \}, \[orders\]\);/g, '');

fs.writeFileSync('components/admin/OrderTable.tsx', content);
