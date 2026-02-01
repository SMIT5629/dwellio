const express = require("express");
const router = express.Router({ mergeParams: true });
const { validateListing } = require("../middlewares/validators")

const wrapAsync = require("../utils/wrapAsync");
const listingsController = require("../controllers/listing.controller");

//index route
router.get("/", wrapAsync(listingsController.index));

//newlisting form route
router.get("/new", listingsController.renderNewForm);

//show route
router.get("/:id", wrapAsync(listingsController.showListing));

//edit listing route
router.get("/:id/edit", wrapAsync(listingsController.renderEditForm));

//create listing
router.post("/", validateListing(false), wrapAsync(listingsController.createListing));

//update listing
router.put("/:id", validateListing(true), wrapAsync(listingsController.updateListing));

//delete lisiting
router.delete("/:id", wrapAsync(listingsController.deleteListing));

module.exports = router;
