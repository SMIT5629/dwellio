const mongoose = require("mongoose");
const Review = require("./review.model")

const ListingSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    image: {
        default: "https://share.google/vpNqSxprSlVOskGZ3",
        type: String,
        set: (v) => v === "" ? "https://share.google/vpNqSxprSlVOskGZ3" : v
    },
    price: {
        type: Number,

    },
    location: {
        type: String,

    },
    country: {
        type: String,

    },
    contactdetail: {
        type: String,
    },
    holdername: {
        type: String,
    },
    reviews: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Review"
        }
    ],
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }

},  { timestamps: true })


// Automatically deletes associated reviews when a listing is deleted

ListingSchema.post("findOneAndDelete", async (listing) => {
    if (listing) {
        await Review.deleteMany({ _id: { $in: listing.reviews } })
    }


})

module.exports = mongoose.model('Listing', ListingSchema);