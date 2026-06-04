const mongoose = require("mongoose");
const passportLocalMongoose =
    require("passport-local-mongoose").default;

const UserSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true
    },
    //for profile purpose only
    username: {
        type: String,
        unique: true,
        sparse: true,     // allows nulls safely
        trim: true,
        lowercase: true
    },
    avatar: {
        type: String,
        default: null
    }
},  { timestamps: true });

// Enables Passport authentication using email as the username
UserSchema.plugin(passportLocalMongoose, {
    usernameField: "email"
});

module.exports = mongoose.model("User", UserSchema);
