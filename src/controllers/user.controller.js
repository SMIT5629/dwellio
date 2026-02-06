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

        const newUser = new User({ email,username });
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


module.exports = {
    signUpForm,
    signUp,
    login,
    loginForm,
    logout
};
