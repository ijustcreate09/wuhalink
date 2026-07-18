const fs = require('fs');
let code = fs.readFileSync('./context/AppContext.tsx', 'utf8');

const replacement = `    const balances = JSON.parse(localStorage.getItem("user_balances") || "{}");
    if (isSignup && extraData && extraData.initialDeposit !== undefined) {
      balances[fixedId] = extraData.initialDeposit;
      localStorage.setItem("user_balances", JSON.stringify(balances));
    } else if (balances[fixedId] === undefined) {
      balances[fixedId] = finalType === UserType.DRIVER ? 4500 : 800;
      localStorage.setItem("user_balances", JSON.stringify(balances));
    }`;

code = code.replace(
  `    const balances = JSON.parse(localStorage.getItem("user_balances") || "{}");\n    if (balances[fixedId] === undefined) {\n      balances[fixedId] = finalType === UserType.DRIVER ? 4500 : 800; // default initial balance is 4500 for demo driver, 800 for users\n      localStorage.setItem("user_balances", JSON.stringify(balances));\n    }`,
  replacement
);

fs.writeFileSync('./context/AppContext.tsx', code);
