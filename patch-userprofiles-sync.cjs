const fs = require('fs');
let content = fs.readFileSync('context/AppContext.tsx', 'utf8');

content = content.replace(/localStorage\.setItem\("user_profiles", JSON\.stringify\(userProfiles\)\);/g, 
`localStorage.setItem("user_profiles", JSON.stringify(userProfiles));
       setUserProfiles(userProfiles);`);

fs.writeFileSync('context/AppContext.tsx', content);
