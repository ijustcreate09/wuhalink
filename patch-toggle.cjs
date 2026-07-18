const fs = require('fs');
let content = fs.readFileSync('context/AppContext.tsx', 'utf8');

const replacement = `  const toggleUserStatus = (targetUserId: string, reason: string) => {
    setAccountStatuses((prev) => {
      const current = prev[targetUserId];
      let newStatus: "ACTIVE" | "SUSPENDED" | "PENDING_APPROVAL" = current?.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
      if (reason === "APPROVED") newStatus = "ACTIVE";
      if (reason === "REJECTED") newStatus = "SUSPENDED";
      
      const updated = { ...prev, [targetUserId]: { status: newStatus, reason } };
      
      // Update the user profile
      const profiles = JSON.parse(localStorage.getItem("user_profiles") || "{}");
      if (profiles[targetUserId]) {
         profiles[targetUserId].status = newStatus;
         localStorage.setItem("user_profiles", JSON.stringify(profiles));
         setUserProfiles(profiles);
         pushProfileToFirestore(profiles[targetUserId]);
      }

      // Attempt to immediately mutate the logged in user if it matches
      if (user?.id === targetUserId || user?.phoneNumber === targetUserId) {
        setUser((u) => (u ? { ...u, status: newStatus } : u));
      }
      
      logAdminAction(
        newStatus === "SUSPENDED" ? "suspend_user" : "reinstate_user",
        targetUserId,
        undefined,
        reason
      );
      
      return updated;
    });
  };`;

content = content.replace(/const toggleUserStatus = \(targetUserId: string, reason: string\) => \{[\s\S]*?return updated;\n    \}\);\n  \};/m, replacement);

// Update login signup to set PENDING_APPROVAL for DRIVERS and INSTITUTION
content = content.replace(/profileOpts = \{\n          \.\.\.profileOpts,\n          name: name,\n          aliasName: aliasName,\n          subCity: subCity,\n          woreda: woreda,\n          carNumber: extraData\?\.carNumber,\n          tinNumber: extraData\?\.tinNumber,\n          companyName: extraData\?\.companyName \|\| aliasName,\n          type: finalType\n       \};/, 
`profileOpts = {
          ...profileOpts,
          name: name,
          aliasName: aliasName,
          subCity: subCity,
          woreda: woreda,
          carNumber: extraData?.carNumber,
          tinNumber: extraData?.tinNumber,
          companyName: extraData?.companyName || aliasName,
          type: finalType,
          status: finalType === UserType.STANDARD ? "ACTIVE" : "PENDING_APPROVAL"
       };`);

fs.writeFileSync('context/AppContext.tsx', content);
