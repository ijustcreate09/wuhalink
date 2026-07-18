const fs = require('fs');
let code = fs.readFileSync('./context/AppContext.tsx', 'utf8');

// Add addUserProfile to AppState interface
code = code.replace(
  'updateUser: (updates: Partial<User>) => void;',
  'updateUser: (updates: Partial<User>) => void;\n  addUserProfile: (user: User) => void;'
);

// Add implementation in AppProvider
code = code.replace(
  'const updateUser = (updates: Partial<User>) => {',
  'const addUserProfile = (newUser: User) => {\n    setUserProfiles(prev => {\n      const updated = { ...prev, [newUser.id]: newUser };\n      localStorage.setItem("user_profiles", JSON.stringify(updated));\n      return updated;\n    });\n    showToast(`${newUser.name} account created successfully`, "success");\n  };\n\n  const updateUser = (updates: Partial<User>) => {'
);

// Add to context value
code = code.replace(
  'updateUser,',
  'updateUser,\n    addUserProfile,'
);

fs.writeFileSync('./context/AppContext.tsx', code);
