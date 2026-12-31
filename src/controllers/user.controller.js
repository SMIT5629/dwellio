const User = require("../models/User.model");

const signUpForm = (req, res) => {
    if (req.isAuthenticated()) {
        return res.redirect("/listings");
    }
    res.render("users/signup");
};

// Signup user
const signUp = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!email || !username || !password) {
            req.flash("error", "Email, username, and password are required.");
            return res.redirect("/signup");
        }

        if (password.length < 6) {
            req.flash("error", "Password must be at least 6 characters.");
            return res.redirect("/signup");
        }

        // Always enforce standard user role on public signup
        const newUser = new User({
            email: email.trim().toLowerCase(),
            username: username.trim().toLowerCase(),
            role: "user",
        });

        // Use ImageKit URL if avatar image was uploaded
        if (req.imageUrl) {
            newUser.avatar = req.imageUrl;
        }

        const registeredUser = await User.register(newUser, password);

        req.login(registeredUser, (err) => {
            if (err) {
                req.flash("error", "Auto-login failed. Please log in manually.");
                return res.redirect("/login");
            }
            req.flash("success", "Welcome to Dwellio!");
            return res.redirect("/listings");
        });
    } catch (err) {
        req.flash("error", err.message);
        return res.redirect("/signup");
    }
};

// Render login form
const loginForm = (req, res) => {
    if (req.isAuthenticated()) {
        return res.redirect("/listings");
    }
    res.render("users/login");
};

// Login user
const login = (req, res) => {
    req.flash("success", `Welcome back, ${req.user.username}!`);
    const redirectUrl = res.locals.redirectUrl || "/listings";
    res.redirect(redirectUrl);
};

// Logout user
const logout = (req, res, next) => {
    req.logout((err) => {
        if (err) {
            return next(err);
        }
        req.flash("success", "Logged out successfully!");
        res.redirect("/listings");
    });
};

// Update avatar
const updateAvatar = async (req, res) => {
    try {
        if (!req.user) {
            req.flash("error", "You must be logged in to update avatar");
            return res.redirect("/login");
        }

        if (!req.imageUrl) {
            req.flash("error", "No image was uploaded");
            return res.redirect("/profile");
        }

        await User.findByIdAndUpdate(
            req.user._id,
            { avatar: req.imageUrl },
            { new: true }
        );

        req.flash("success", "Avatar updated successfully!");
        res.redirect("/profile");
    } catch (err) {
        req.flash("error", err.message);
        res.redirect("/profile");
    }
};

module.exports = {
    signUpForm,
    signUp,
    login,
    loginForm,
    logout,
    updateAvatar,
};
