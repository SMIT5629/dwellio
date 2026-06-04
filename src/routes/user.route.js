const express = require("express");
const router = express.Router({ mergeParams: true });

const wrapAsync = require("../utils/wrapAsync");
const userControllers = require("../controllers/user.controller");
const passport = require("passport");
const { saveRedirectUrl, isLoggedIn } = require("../middlewares/auth");
const { upload, uploadToImageKit } = require("../middlewares/imagekit");

// signup
router
    .route("/signup")
    .get(userControllers.signUpForm)
    .post(
        upload.single("avatar"),
        uploadToImageKit,
        wrapAsync(userControllers.signUp)
    );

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

// update avatar
router.post(
    "/avatar",
    isLoggedIn,
    upload.single("avatar"),
    uploadToImageKit,
    wrapAsync(userControllers.updateAvatar)
);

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


