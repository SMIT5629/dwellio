const express = require("express");
const router = express.Router({ mergeParams: true });

// router.get("/about", (req, res) => {
//     res.render("pages/about");
// });

// router.get("/privacy", (req, res) => {
//     res.render("pages/privacy");
// });

// router.get("/terms", (req, res) => {
//     res.render("pages/terms");
// });

["about", "privacy", "terms"].forEach(page => {
    router.get(`/${page}`, (req, res) => {
        res.render(`pages/${page}`);
    });
});

module.exports = router;