const User = require("../models/User.model")
const ExpressError = require("../utils/ExpressErrors");
const passport = require("passport");


const signUpForm = (req, res) => {
    res.render("users/signup");
};

//signup user
const signUp = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        const newUser = new User({ email, username });
        
        // Use ImageKit URL if avatar image was uploaded
        if (req.imageUrl) {
            newUser.avatar = req.imageUrl;
        }
        
        const registeredUser = await User.register(newUser, password);

        req.login(registeredUser, err => {
            if (err) {
                req.flash("error", "Auto-login failed. Please login manually.");
                return res.redirect("/login");
            }
            req.flash("success", "Welcome to Airbnb!");
            return res.redirect("/listings");
        });

    } catch (err) {
        req.flash("error", err.message);
        return res.redirect("/signup");
    }
};


//render login form
const loginForm = (req, res) => {
    res.render("users/login");
};

//login user
const login = (req, res) => {
    req.flash("success", "Welcome back, Dude!");
    const redirectUrl = res.locals.redirectUrl || "/listings";
    res.redirect(redirectUrl);
};

//logout user
const logout = (req,res,next)=>{
    req.logout((err)=>{
        if (err) {
            next(err)
        }
        req.flash("success", "Logout succecssfully!");
        res.redirect("/listings")
    })
}

//update avatar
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

        const updatedUser = await User.findByIdAndUpdate(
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
    updateAvatar
};
