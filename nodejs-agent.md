# nodejs-agent.md — How Ahmed writes Node.js (learned from `saraha app`)

> Read this before touching any code in this project (and use it as the default style for his other Node.js backends).
> Owner: Ahmed Albadry (CS student, Cyber Security track, Ain Shams). For the full profile see `me.md`.

## How to work with Ahmed
- Reply in **English**. Be direct, technical, short. Give **ready-to-use code**, minimal lecture, but say *why* when a fix isn't obvious (he wants to understand, not just copy).
- **Security first, then efficiency.** He builds things, then hardens them. Flag security problems you notice, and fix them in the project's own style.
- **Match the existing code.** Don't refactor, rename, reformat or "modernize" unless asked. Small diffs.
- **Never read or print `.env.development` / `.env.production`** (real secrets). `.env.example` is the reference for variable names. If you add a variable, add it to `.env.example` and `config.service.js`.
- Ask before: adding dependencies, changing the folder structure, changing DB schemas that affect existing data.

## Stack
- Node.js, **ES modules** (`"type": "module"`), **Express 5**, **Mongoose 9** (MongoDB), **Redis** (`redis` client, Upstash-style URL), **zod 4** validation.
- Auth: `jsonwebtoken`, `bcrypt`, `google-auth-library` (Google login). Mail: `nodemailer` (Gmail). Uploads: `multer` + `file-type` (magic-number checks). Security/ops: `helmet`, `cors`, `morgan`, `express-rate-limit`, `cross-env`, `pm2` for production.
- Scripts: `npm run start:dev` (`node --watch src/main.js`, `NODE_ENV=development`), `npm run start:prod` (pm2). No test framework yet.
- Env files: `.env.${NODE_ENV}` loaded in `src/config/config.service.js`. Always import config from there (`configService.X`), not `process.env` directly.

## Project structure (follow it exactly)
```
src/
  main.js                 # app bootstrap: middleware order, routers, errorHandler, listen
  config/config.service.js
  DB/
    connection.js, redis.connection.js
    model/<name>.model.js  (+ index.js barrel)
    repo/base.repo.js      # generic repo factory
    repo/<name>.repo.js    # = repo(model); index.js exports short aliases (ur, mr, ...)
  modules/<feature>/
    <feature>.controller.js   # Router + routes only
    <feature>.service.js      # business logic, named exports
    <feature>.validation.js   # zod schema factories
  modules/index.js           # exports authRouter, userRouter, messageRouter
  common/
    enums/ middleware/ security/ service/ events/ templates/ utils/
    index.js                 # ONE barrel that re-exports everything common
```
- **Import from barrels:** `import { exeption, successResponce, validator, auth } from "../../common/index.js"` and `import { ur } from "../../DB/repo/index.js"`. Always include the `.js` extension.
- New feature = new folder in `modules/` with controller + service + validation, then register in `modules/index.js` and `main.js` (`app.use("/feature", featureRouter)`).
- New enum = `common/enums/<name>.enum.js` + export in `common/enums/index.js`. Enums are plain objects with **numeric** values; schemas use `Object.values(enum)`.

## Conventions by layer
**Controllers** (thin): `export let xRouter = Router({ caseSensitive: true, strict: true, mergeParams: true })`, then `xRouter.post("/path", limiter, validator(schema), async (req, res, next) => { ... })`.
- Handlers are `async` with **no try/catch**: Express 5 forwards rejected promises to `errorHandler`.
- Read validated input from `req.validate.body|query|params`; call the service; return `successResponce({ res, status, message, data })`.
- Per-route limiters via `createRateLimiter({ windowMs, limit, prefix, skipSuccessfulRequests })`. Global limiter in `main.js`.

**Services** (logic): `export const doThing = async ({ ... }) => { ... }`, object-style args. Throw with `exeption`, don't `res.json`.
- Errors: `exeption.NotFound("msg")`, `.BadRequest`, `.Unauthorized`, `.Forbidden`, `.Conflict`, `.TooManyRequests`, ... They **throw** `new Error(message, { cause: statusCode })`; `errorHandler` returns `res.status(err.cause || 500)`. Stack is hidden when `NODE_ENV=production`.
- Helper pattern: small private functions at the top of the service file (`cheackUserExestance`, `revokeTokens`, `createAndSendOTP`, `verifyOTP`) and exported functions below.

**Repos**: every method takes **one options object**: `ur.findOne({ filter, projection, options, populate })`, `ur.create({ data })`, `ur.updateOne({ filter, update })`, `mr.pagination({ filter, page, limit, select })`. `findOneAndUpdate` returns the new doc by default. Don't call Mongoose models directly from services — add a method to `base.repo.js` if one is missing.

**Validation**: zod schema **factories** that take a language: `export const loginSchema = (lang = langEnum.en) => z.object({ body: z.strictObject({ ... }) })`. Use `z.strictObject` so unknown fields are rejected. Reuse field builders from `GF` (`GF.email(lang)`, `GF.password(lang)`, `GF.phone(lang)`, `GF.id(lang)`, `GF.page`, `GF.limit`). Messages are localized en/ar through `getErrorMessage`. The `validator(schema)` middleware passes the `accept-language` header and puts the parsed result in `req.validate`.

**Models**: Mongoose schemas with `timestamps: true, strict: true, strictQuery: true`, virtuals on in `toJSON/toObject`, enums via `Object.values(...)`, conditional `required: function () {...}`. Export as `export const xModel = mongoose.model("X", schema)`.

**Responses**: always `{ message, data }` via `successResponce`. Messages are short lowercase-ish English strings.

## Security patterns already in the project (keep using them)
- Passwords hashed with bcrypt (`myHash`/`myCompare`, salt rounds from config). Sensitive fields (phone) encrypted with `encryption()`/`decryption()`. Queries exclude password (`projection: "-password"`).
- JWT: separate **access and refresh secrets per role** (admin/user); every token pair shares a `jti`. **Revocation** is stored in Redis (`userRevokeKey`); logout-all sets `changeCredentialsAt` and tokens issued before it are rejected. `auth({ tokenType })` middleware sets `req.user` and `req.payload`; `optionalAuth()` for public-but-identity-aware routes.
- OTP flows (signup confirm, forgot password): OTP + trial counters + temporary blocks all in Redis through the key builders in `common/service/cache.key.service.js` (`key.*`) and the cache wrapper (`cs.set/get/ttl/incrBy/del/deleteByPrefix`). Emails are sent via `emailEvent.emit(subjectEnum.x, { email, otp })` (EventEmitter, fire-and-forget).
- Rate limiting is Redis-backed (custom store in `rateLimiter.js`). CORS is an allow-list from `ORIGINS`. `helmet` always on.
- Uploads: multer + magic-number check (`file-type`), image-only types for messages.

## Code style (as he actually writes it)
- No formatter enforced. Indentation is mixed (2 or 4 spaces) and semicolons are inconsistent: **match the file you are editing**. Double quotes.
- Uses `let` often, `const` for helpers; arrow functions; `export let x = ...` for routers.
- File/identifier spellings in the repo contain typos that other files import: `exeption`, `exeptions.js`, `responce`, `successResponce`, `authntication.js`, `errorHandeler.js`, `generalFilds.js`, `confermEmail`, `cheackUserExestance`. **Do not "fix" these spellings** unless he asks (it breaks imports). Use the existing names.
- Comments are rare. Don't add heavy comment blocks or JSDoc.

## Fixes applied 2026-12-02 (keep these behaviors)
1. Unverified users expire after **1 hour** (`expireAfterSeconds: 3600` in `user.model.js`).
2. `logOut({ payload, action })` takes one object; `logoutEnum.all` now really logs out all devices.
3. `verifyToken` runs `jwt.verify` **before** any Redis/DB lookup; a bad or expired token returns 401, never a crash. `createToken` has no fallback secret.
4. `cs.get` reads Redis once; `cs.keys` uses `SCAN` (`scanIterator`), not `KEYS`.
5. Every auth route has a zod validator (`resendOtpSchema`, `sendOtpSchema`, `verifyOtpSchema`, `resetPasswordSchema`). `/forgetPassword` always uses `subjectEnum.forgetPassword` (the client can't choose the subject). `ORIGINS` is safe when unset. `REDIS_TOKEN` is in `.env.example`.
- Still note: `signUp` must keep forcing `role: RoleEnum.user` (the schema allows an optional `role`). `GF.password` allows 5 chars but the model requires 8.

## When adding or changing code, checklist
- [ ] Controller thin, logic in service, validation in a zod factory with `z.strictObject`.
- [ ] DB access only through repos; one options object per call.
- [ ] Errors via `exeption.*`; success via `successResponce`.
- [ ] New env var → `.env.example` + `config.service.js`.
- [ ] New secret/route that can be abused → rate limiter with its own `prefix`.
- [ ] No secrets, tokens or real emails in code or logs. Don't commit `.env.*` (already git-ignored except `.env.example`).
- [ ] Export through the nearest `index.js` barrel.
