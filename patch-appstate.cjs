const fs = require('fs');
let content = fs.readFileSync('context/AppContext.tsx', 'utf8');

// Add state: const [userProfiles, setUserProfiles] = useState<Record<string, User>>({});
content = content.replace(/const \[orders, setOrders\] = useState<Order\[\]>\(\[\]\);/, 
`const [orders, setOrders] = useState<Order[]>([]);
  const [userProfiles, setUserProfiles] = useState<Record<string, User>>({});`);

// Update onSnapshot to set the state
content = content.replace(/localStorage\.setItem\("user_profiles", JSON\.stringify\(dbProfiles\)\);/g, 
`localStorage.setItem("user_profiles", JSON.stringify(dbProfiles));
        setUserProfiles(dbProfiles);`);

// Update interface AppState to include userProfiles
content = content.replace(/selectPaymentMethod: \(orderId: string, paymentMethod: 'CASH' \| 'TELEBIRR' \| 'CREDIT'\) => void;/g, 
`selectPaymentMethod: (orderId: string, paymentMethod: 'CASH' | 'TELEBIRR' | 'CREDIT') => void;
  userProfiles: Record<string, User>;`);

// Export it in value
content = content.replace(/selectPaymentMethod,/, 
`selectPaymentMethod,
        userProfiles,`);

fs.writeFileSync('context/AppContext.tsx', content);
