const express = require("express");
const router = express.Router({ mergeParams: true });

const wrapAsync = require("../utils/wrapAsync");
const userControllers = require("../controllers/user.controller");
const passport = require("passport");
const { saveRedirectUrl } = require("../middlewares/auth");

// signup
router
    .route("/signup")
    .get(userControllers.signUpForm)
    .post(wrapAsync(userControllers.signUp));

// login
router
    .route("/login")
    .get(userControllers.loginForm)
    .post(
        saveRedirectUrl,
        passport.authenticate("local", {
            failureRedirect: "/login",
            failureFlash: "Invalid username or password",
        }),
        userControllers.login
    );

// logout
router.get("/logout", userControllers.logout);

module.exports = router;
// router.get("/signup", userControllers.signUpForm);
// router.post("/signup", wrapAsync(userControllers.signUp));
// router.get("/login", userControllers.loginForm);
// router.post(
//     "/login",
//     saveRedirectUrl,
//     passport.authenticate("local", {
//         failureRedirect: "/login",
//         failureFlash: "Invalid username or password"
//     }),
//     userControllers.login
// );


// router.post("/login", userControllers.login);
// router.get("/logout", userControllers.logout);


