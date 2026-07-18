const fs = require('fs');
let content = fs.readFileSync('context/AppContext.tsx', 'utf8');

const regex = /const dummyObj: Order = \{\s*id: \`dummy-\$\{Date\.now\(\)\}-\$\{i\}\`,[\s\S]*?history: \[\s*\{ timestamp: Date\.now\(\), action: "System Generated", actor: "System" \},\s*\],\s*\};/m;

const replacement = `const typeRand = Math.random();
      let oType = OrderType.WATER;
      if (typeRand > 0.75) oType = OrderType.WASTE;
      else if (typeRand > 0.5) oType = OrderType.LIQUID_WASTE;
      else if (typeRand > 0.25) oType = OrderType.EVENT;

      const dummyObj: Order = {
        id: \`dummy-\${Date.now()}-\${i}\`,
        creatorId: userId,
        creatorType: UserType.STANDARD,
        clientPhone: phoneNum,
        clientName: name,
        type: oType,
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
      };`;

content = content.replace(regex, replacement);

fs.writeFileSync('context/AppContext.tsx', content);
