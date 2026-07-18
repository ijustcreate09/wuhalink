const fs = require('fs');
let content = fs.readFileSync('context/AppContext.tsx', 'utf8');

content = content.replace(/const \[orders, setOrders\] = useState<Order\[\]>\(\(\) => \{/, 
`const [userProfiles, setUserProfiles] = useState<Record<string, User>>({});
  const [orders, setOrders] = useState<Order[]>(() => {`);

fs.writeFileSync('context/AppContext.tsx', content);
