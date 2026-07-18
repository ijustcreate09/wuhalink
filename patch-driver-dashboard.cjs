const fs = require('fs');
let content = fs.readFileSync('pages/DriverDashboard.tsx', 'utf8');

content = content.replace(/const \[userProfiles, setUserProfiles\] = useState<Record<string, any>>\(\{\}\);\n/, ``);
content = content.replace(/  useEffect\(\(\) => \{\n    setUserProfiles\(JSON\.parse\(localStorage\.getItem\("user_profiles"\) \|\| "\{\}"\)\);\n  \}, \[orders\]\);\n/, ``);

// ensure userProfiles is pulled from useApp()
if (!content.includes('userProfiles')) {
  // It's used in the file, but we just removed the local state.
  // Add it to useApp
  content = content.replace(/user,\n    orders,/, `user,\n    orders,\n    userProfiles,`);
}

fs.writeFileSync('pages/DriverDashboard.tsx', content);
