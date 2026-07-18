const fs = require('fs');
let content = fs.readFileSync('components/admin/AccountManagement.tsx', 'utf8');

content = content.replace(/const { accountStatuses, toggleUserStatus, updateDriverCapacity, showToast } = useApp\(\);/, 
`const { accountStatuses, toggleUserStatus, updateDriverCapacity, showToast, userProfiles } = useApp();`);

content = content.replace(/const \[realAccounts, setRealAccounts\] = useState<any\[\]>\(\[\]\);\n\n  React\.useEffect\(\(\) => \{\n    const profiles = JSON\.parse\(localStorage\.getItem\('user_profiles'\) \|\| '\{\}'\);\n    const arr = Object\.values\(profiles\)\.map\(\(p: any\) => \(\{\n      id: p\.id,\n      name: p\.name,\n      phone: p\.phoneNumber,\n      type: p\.type \|\| "STANDARD",\n      initialCapacity: p\.tankCapacity \|\| 0,\n      initialBalance: p\.balance \|\| 0,\n    \}\)\);\n    setRealAccounts\(arr\);\n  \}, \[\]\);/, 
`const realAccounts = React.useMemo(() => {
    return Object.values(userProfiles).map((p: any) => ({
      id: p.id,
      name: p.name,
      phone: p.phoneNumber,
      type: p.type || "STANDARD",
      initialCapacity: p.tankCapacity || 0,
      initialBalance: p.balance || 0,
    }));
  }, [userProfiles]);`);

content = content.replace(/setRealAccounts\(prev => prev\.map\(a => a\.id === id \? \{\.\.\.a, initialCapacity: Number\(tempCapacity\)\} : a\)\);/g, 
`// State updates via Firestore listener now`);

fs.writeFileSync('components/admin/AccountManagement.tsx', content);
