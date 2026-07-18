const fs = require('fs');
let code = fs.readFileSync('./context/AppContext.tsx', 'utf8');

code = code.replace(
  'signInAnonymously(auth).catch((error) => {\n      console.error("Failed anonymous sign-in", error);\n    });',
  'if (auth.app.options.apiKey && auth.app.options.apiKey !== "remixed-api-key" && auth.app.options.apiKey !== "your-api-key") {\n      signInAnonymously(auth).catch((error) => {\n        console.error("Failed anonymous sign-in", error);\n      });\n    }'
);

fs.writeFileSync('./context/AppContext.tsx', code);
