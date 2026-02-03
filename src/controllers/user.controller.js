const User = require("../models/User.model")
const ExpressError = require("../utils/ExpressErrors");
const passport = require("passport");


const signUpForm = (req, res) => {
    res.render("users/signup");
};

const signUp = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        const newUser = new User({ username,email });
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


const loginForm = (req, res) => {
    res.render("users/login");
};

const login = async (req, res, next) => {
    passport.authenticate("local", (err, user, info) => {
        if (err) return next(err);
        if (!user) {
            req.flash("error", "Invalid username or password");
            return res.redirect("/login");
        }
        req.logIn(user, (err) => {
            if (err) return next(err);
            req.flash("success", "Welcome back to Dude!");
            return res.redirect("/listings");
        });
    })(req, res, next);
};


module.exports = {
    signUpForm,
    signUp,
    login,
    loginForm
};
