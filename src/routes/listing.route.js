const express = require("express");
const router = express.Router({ mergeParams: true });
const { validateListing } = require("../middlewares/validators")
const { upload, uploadToImageKit } = require("../middlewares/imagekit");

const wrapAsync = require("../utils/wrapAsync");
const listingsController = require("../controllers/listing.controller");
const { isLoggedIn } = require("../middlewares/auth");

//index + create 
router
    .route("/")
    .get(wrapAsync(listingsController.index))
    .post(
        isLoggedIn,
        upload.single("listing[image]"),
        uploadToImageKit,
        validateListing(false),
        wrapAsync(listingsController.createListing)
    );

//new from 
router.get("/new", isLoggedIn, listingsController.renderNewForm);

// show + update + delete
router
    .route("/:id")
    .get(wrapAsync(listingsController.showListing))
    .put(
        isLoggedIn,
        upload.single("listing[image]"),
        uploadToImageKit,
        validateListing(true),
        wrapAsync(listingsController.updateListing)
    )
    .delete(
        isLoggedIn,
        wrapAsync(listingsController.deleteListing)
    );

// EDIT FORM
router.get(
    "/:id/edit",
    isLoggedIn,
    wrapAsync(listingsController.renderEditForm)
);

module.exports = router;


// // index
// router.get("/", wrapAsync(listingsController.index));

// // new listing form
// router.get("/new", isLoggedIn,listingsController.renderNewForm);

// // show
// router.get("/:id", wrapAsync(listingsController.showListing));

// // edit listing form
// router.get("/:id/edit", isLoggedIn, wrapAsync(listingsController.renderEditForm));

// // create listing
// router.post(
//     "/",
//     isLoggedIn,
//     validateListing(false),
//     wrapAsync(listingsController.createListing)
// );

// // update listing
// router.put(
//     "/:id",
//     isLoggedIn,
//     validateListing(true),
//     wrapAsync(listingsController.updateListing)
// );

// // delete listing
// router.delete(
//     "/:id",
//     isLoggedIn,
//     wrapAsync(listingsController.deleteListing)
// );


