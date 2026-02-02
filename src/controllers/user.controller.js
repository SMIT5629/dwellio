const User = require("../models/User.model")
const ExpressError = require("../utils/ExpressErrors");

const signUpForm = (req, res) => {
    res.render("users/signup");
};

const signUp = async (req, res) => {
   try {
        const { username, email, password } = req.body;

        const newUser = new User({ username, email });
        const registeredUser = await User.register(newUser, password);

        req.flash("success", "Welcome to Wanderlust!");
        res.redirect("/listings");
    } catch (err) {
        req.flash("error", err.message);
        res.redirect("/signup");
    }
}

module.exports = {
    signUpForm,
    signUp
};
