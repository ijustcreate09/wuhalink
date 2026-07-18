const fs = require('fs');
let code = fs.readFileSync('./context/AppContext.tsx', 'utf8');

// 1. Add transferScreenshots to AppState
code = code.replace(
  'userProfiles: Record<string, User>;',
  'userProfiles: Record<string, User>;\n  transferScreenshots: TransferScreenshot[];\n  addTransferScreenshot: (ts: TransferScreenshot) => void;\n  updateScreenshotStatus: (id: string, status: "APPROVED" | "REJECTED") => void;'
);

// 2. Add transferScreenshots state in AppProvider
code = code.replace(
  'const [userProfiles, setUserProfiles] = useState<Record<string, User>>(() => {',
  'const [transferScreenshots, setTransferScreenshots] = useState<TransferScreenshot[]>(() => {\n    const stored = localStorage.getItem("transfer_screenshots");\n    return stored ? JSON.parse(stored) : [];\n  });\n\n  const addTransferScreenshot = (ts: TransferScreenshot) => {\n    setTransferScreenshots(prev => {\n      const updated = [...prev, ts];\n      localStorage.setItem("transfer_screenshots", JSON.stringify(updated));\n      return updated;\n    });\n  };\n\n  const updateScreenshotStatus = (id: string, status: "APPROVED" | "REJECTED") => {\n    setTransferScreenshots(prev => {\n      const updated = prev.map(s => s.id === id ? { ...s, status } : s);\n      localStorage.setItem("transfer_screenshots", JSON.stringify(updated));\n      return updated;\n    });\n  };\n\n  const [userProfiles, setUserProfiles] = useState<Record<string, User>>(() => {'
);

// 3. Add to contextValue
code = code.replace(
  'userProfiles,',
  'userProfiles,\n    transferScreenshots,\n    addTransferScreenshot,\n    updateScreenshotStatus,'
);

// Add imports if needed
if(!code.includes('TransferScreenshot')) {
  code = code.replace(
    'ToastMessage',
    'ToastMessage, TransferScreenshot'
  );
}

fs.writeFileSync('./context/AppContext.tsx', code);
