const fs = require('fs');

const fileContent = fs.readFileSync('context/AppContext.tsx', 'utf8');

const regex = /const adminGenerateDummyData = \(\) => \{[\s\S]*?\};\n\n  const verifyDriver/m;

const replacement = `const adminGenerateDummyData = () => {
    const names = [
      "Tariku Mamo",
      "Hana Girma",
      "Yonas Alemu",
      "Selamawit Tekle",
      "Mulugeta Tesfaye",
    ];

    const newOrders = [];

    for (let i = 0; i < 5; i++) {
      const phoneNum = \`+251911\${Math.floor(100000 + Math.random() * 900000)}\`;
      const userId = \`user-\${Date.now()}-\${i}\`;
      const name = names[i % names.length];
      const subCity = SUB_CITIES[Math.floor(Math.random() * SUB_CITIES.length)];
      
      // Create user profile
      const userProfile = {
        id: userId,
        name: name,
        phoneNumber: phoneNum,
        type: UserType.STANDARD,
        subCity: subCity,
        woreda: "02",
        createdAt: Date.now() - Math.random() * 10000000,
        score: 0
      };
      
      pushProfileToFirestore(userProfile);
      
      // Update local storage for immediate reflection
      const currentProfiles = JSON.parse(localStorage.getItem('user_profiles') || '{}');
      currentProfiles[userId] = userProfile;
      localStorage.setItem('user_profiles', JSON.stringify(currentProfiles));

      // Create Order
      const dummyObj = {
        id: \`dummy-\${Date.now()}-\${i}\`,
        creatorId: userId,
        creatorType: UserType.STANDARD,
        clientPhone: phoneNum,
        clientName: name,
        type: Math.random() > 0.3 ? OrderType.WATER : OrderType.WASTE,
        status: OrderStatus.PENDING,
        createdAt: Date.now() - Math.random() * 1000000,
        isEmergency: Math.random() > 0.8,
        details: {
          subCity: subCity,
          woreda: "02",
          landmark: "Near Demo Location",
          materials: ["Plastic", "Iron"],
          weight: Math.floor(Math.random() * 50) + 10,
        },
        synced: true,
        history: [
          { timestamp: Date.now(), action: "System Generated", actor: "System" },
        ],
      };
      pushOrderToFirestore(dummyObj);
      newOrders.push(dummyObj);
    }
    
    setOrders((prev) => [...newOrders, ...prev]);
    showToast("Generated 5 realistic user accounts & orders.", "success");
  };

  const verifyDriver`;

const newContent = fileContent.replace(regex, replacement);

fs.writeFileSync('context/AppContext.tsx', newContent);
