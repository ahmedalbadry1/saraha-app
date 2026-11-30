import { Router } from "express";
import * as ms from "./message.service.js"
import { successResponce, optionalAuth, validator, localUpload, processFiles, fileTypes, auth, tokenTypeEnum, createRateLimiter } from "../../common/index.js";
import { createMessageSchema, getMessagesSchema, deleteMessageSchema, } from "./message.validation.js";

const messageLimiter = createRateLimiter({ windowMs: 60 * 1000, limit: 10, prefix: "rl:message" });

export let messageRouter = Router({
    caseSensitive: true,
    strict: true,
    mergeParams: true,
})

messageRouter.post("/", messageLimiter, optionalAuth(), localUpload({ storageFolder: "messages", types: fileTypes.image }).array("files"), processFiles({ types: fileTypes.image, storageFolder: "messages", }), validator(createMessageSchema), async (req, res, next) => {



    const message = await ms.createMessage(req.user, req.body, req.files);
    return successResponce({
        res,
        status: 201,
        message: "Message created successfully",
        data: { message },
    });


})



messageRouter.get("/", auth({ tokenType: tokenTypeEnum.access }), validator(getMessagesSchema), async (req, res, next) => {

    let data = await ms.getMessages(req.user, req.validate.query)
    successResponce({
        res, message: "Data fetched", data
    })
})








messageRouter.delete("/:messageId", auth({ tokenType: tokenTypeEnum.access }), validator(deleteMessageSchema), async (req, res, next) => {
    let data = await ms.deleteMessage(req.user, req.validate.params)
    successResponce({
        res, message: "Data deleted", data
    })
})