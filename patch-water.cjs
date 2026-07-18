const fs = require('fs');
let code = fs.readFileSync('./pages/CreateWaterOrder.tsx', 'utf8');

code = code.replace(
  'const { user, language, addOrder, isOnline, blackoutZones, showToast, orders, updateUser } = useApp();',
  'const { user, language, addOrder, isOnline, blackoutZones, showToast, orders, updateUser, addTransferScreenshot } = useApp();'
);

code = code.replace(
  '        addOrder(newOrder);',
  '        addOrder(newOrder);\n        if (isDepositUnpaid && screenshotUrl && user) {\n          addTransferScreenshot({\n            id: Date.now().toString(),\n            userId: user.id,\n            orderId: newOrder.id,\n            imageUrl: screenshotUrl,\n            status: "PENDING",\n            amount: 200,\n            createdAt: Date.now()\n          });\n          updateUser({ antiSpamDeposit: 200 });\n        }'
);

fs.writeFileSync('./pages/CreateWaterOrder.tsx', code);
