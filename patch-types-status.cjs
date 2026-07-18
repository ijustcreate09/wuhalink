const fs = require('fs');
let content = fs.readFileSync('types.ts', 'utf8');

content = content.replace(/status\?: 'ACTIVE' \| 'SUSPENDED';/, `status?: 'ACTIVE' | 'SUSPENDED' | 'PENDING_APPROVAL';`);

fs.writeFileSync('types.ts', content);
