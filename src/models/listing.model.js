const mongoose = require("mongoose");
const { set } = require("../app");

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
    contactdetail:{
        type:String,
    },
    holdername:{
        type:String,
    }
    
})

module.exports = mongoose.model('Listing', ListingSchema);