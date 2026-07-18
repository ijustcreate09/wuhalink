const fs = require('fs');
let content = fs.readFileSync('components/admin/DashboardAnalytics.tsx', 'utf8');

const replacementData = `    const waterCount = orders.filter(o => o.type === OrderType.WATER).length;
    const wasteCount = orders.filter(o => o.type === OrderType.WASTE).length;
    const liquidCount = orders.filter(o => o.type === OrderType.LIQUID_WASTE).length;
    const eventCount = orders.filter(o => o.type === OrderType.EVENT).length;

    // Generate mock history data based on orders for the chart
    const _chartData = [
      { name: 'Mon', orders: Math.floor(Math.random() * 20) + 10, completed: Math.floor(Math.random() * 15) + 5 },
      { name: 'Tue', orders: Math.floor(Math.random() * 25) + 15, completed: Math.floor(Math.random() * 20) + 10 },
      { name: 'Wed', orders: Math.floor(Math.random() * 30) + 20, completed: Math.floor(Math.random() * 25) + 15 },
      { name: 'Thu', orders: Math.floor(Math.random() * 40) + 10, completed: Math.floor(Math.random() * 30) + 5 },
      { name: 'Fri', orders: Math.floor(Math.random() * 35) + 20, completed: Math.floor(Math.random() * 30) + 10 },
      { name: 'Sat', orders: Math.floor(Math.random() * 50) + 25, completed: Math.floor(Math.random() * 45) + 20 },
      { name: 'Sun', orders: orders.length > 0 ? orders.length : 12, completed: completed > 0 ? completed : 5 },
    ];

    const _pieData = [
      { name: 'Water', value: waterCount > 0 ? waterCount : 15, color: '#3b82f6' },
      { name: 'Solid Waste', value: wasteCount > 0 ? wasteCount : 8, color: '#10b981' },
      { name: 'Sewage', value: liquidCount > 0 ? liquidCount : 5, color: '#8b5cf6' },
      { name: 'Events', value: eventCount > 0 ? eventCount : 2, color: '#f59e0b' },
    ];`;

content = content.replace(/const waterCount =[\s\S]*?(?=return \{)/m, replacementData + '\n    ');

fs.writeFileSync('components/admin/DashboardAnalytics.tsx', content);
