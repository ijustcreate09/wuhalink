const fs = require('fs');
let code = fs.readFileSync('./context/AppContext.tsx', 'utf8');

code = code.replace(
  'const [userProfiles,\n    transferScreenshots,\n    addTransferScreenshot,\n    updateScreenshotStatus, setUserProfiles]',
  'const [userProfiles, setUserProfiles]'
);

code = code.replace(
  'const [userProfiles,\n      transferScreenshots,\n      addTransferScreenshot,\n      updateScreenshotStatus, setUserProfiles]',
  'const [userProfiles, setUserProfiles]'
);

code = code.replace(
  /const \[userProfiles,\s+transferScreenshots,\s+addTransferScreenshot,\s+updateScreenshotStatus,\s+setUserProfiles\]/g,
  'const [userProfiles, setUserProfiles]'
);


fs.writeFileSync('./context/AppContext.tsx', code);
