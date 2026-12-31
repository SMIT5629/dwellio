require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User.model");

async function main() {
    const emailArg = process.argv[2];
    if (!emailArg) {
        console.log("Usage: node src/init/makeAdmin.js <user-email>");
        process.exit(1);
    }

    await mongoose.connect(process.env.MONGO_URI);
    const user = await User.findOneAndUpdate(
        { email: emailArg.trim().toLowerCase() },
        { role: "admin" },
        { new: true }
    );

    if (!user) {
        console.log(`No user found with email: ${emailArg}`);
    } else {
        console.log(`Promoted ${user.email} (${user.username}) to admin.`);
    }

    await mongoose.disconnect();
}

main().catch((err) => {
    console.error("Failed to promote user:", err);
    process.exit(1);
});
