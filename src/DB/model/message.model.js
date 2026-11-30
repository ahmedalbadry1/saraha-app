import mongoose, { Types } from "mongoose";


const messageSchema = new mongoose.Schema({
    senderId: {
        type: Types.ObjectId
    },
    receiverId: {
        type: Types.ObjectId,
        required: true,

    },
    attachments: {
        type: [{
            url: {
                type: String,
                required: true,
            },
            fieldName: {
                type: String,
                required: true,
            },
            size: {
                type: Number,
                required: true,
            },
            mimetype: {
                type: String,
                required: true,
            },
        }],
        default: [],
    },
    content: {
        type: String,
        minLength: 5,
        maxLength: 5000,
        required: function () {
            return this.attachments.length < 1
        }
    }

}, {
    timestamps: true,
    strict: true,
    strictQuery: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true }
})

export const messageModel = mongoose.model("Message", messageSchema)