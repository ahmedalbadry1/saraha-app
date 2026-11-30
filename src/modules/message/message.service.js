import { mr } from "../../DB/repo/index.js"
import { FilterTypeEnum, exeption } from "../../common/index.js"
export const createMessage = async (user, { receiverId, content }, files = []) => {
    const messageData = {
        receiverId,
        content,
        attachments: files.map((file) => ({
            url: file.path || file.originalname,
            fieldName: file.fieldname,
            size: file.size,
            mimetype: file.mimetype,
        })),
    };


    if (user?._id) {
        messageData.senderId = user._id;
    }

    const message = await mr.create({
        data: messageData,
    });

    return message;
};

export const getMessages = async (user, { limit, page, filterType }) => {
    let filter = {}
    switch (filterType) {
        case FilterTypeEnum.sent:
            filter = { senderId: user._id }
            break;

        case FilterTypeEnum.received:
            filter = { receiverId: user._id }
            break;

        case FilterTypeEnum.all:
            filter = {
                $or: [
                    { senderId: user._id }, { receiverId: user._id }
                ]
            }

            break;
        default:
            break;
    }

    let messages = await mr.pagination({
        filter,
        page,
        limit,
        select: "content"
    })
    return messages
}

export const deleteMessage = async (user, { messageId }) => {
    let message = await mr.findOneAndDelete({
        filter: {
            _id: messageId,
            $or: [
                { senderId: user._id },
                { receiverId: user._id }
            ]
        }
    })
    if (!message) exeption.NotFound("message not founded")

    return message
} 