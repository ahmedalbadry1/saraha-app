import { file, z } from "zod"
import { FilterTypeEnum, GF } from "../../common/index.js"

export const createMessageSchema = (lang) => z.object({
    body: z.strictObject({
        receiverId: GF.id(lang),
        senderId: GF.id(lang).optional(),
        content: z.string().min(5).max(5000),
    }),
    files: z.array(GF.file(lang)).optional(),

}).superRefine((data, ctx) => {
    const hasFiles = Array.isArray(data.files) && data.files.length > 0;
    const hasContent =
        typeof data.body?.content === "string" &&
        data.body.content.trim().length > 0;

    if (!hasFiles && !hasContent) {
        ctx.addIssue({
            code: "custom",
            message: "Message can't be empty",
            path: ["body", "content"],
        });
    }
});

export const deleteMessageSchema = (lang) => z.object({
    params: z.strictObject({
        messageId: GF.id(lang),
    }),
});

export const getMessagesSchema = (lang) => z.object({
    query: z.strictObject({
        page: GF.page.optional(),
        limit: GF.limit.optional(),
        filterType: z.coerce
            .number()
            .pipe(z.enum(FilterTypeEnum))
            .default(FilterTypeEnum.all),
    }),
});