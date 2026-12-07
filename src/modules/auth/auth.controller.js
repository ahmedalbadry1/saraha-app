import { Router } from "express";
import * as us from "./auth.service.js"
import { auth, successResponce, tokenTypeEnum, validator, createRateLimiter, subjectEnum } from "../../common/index.js";
import { loginSchema, signupSchema, confirmEmailSchema, sendOtpSchema, googleLoginSchema, resendOtpSchema, verifyOtpSchema, resetPasswordSchema } from "./auth.validation.js";

const authLimiter = createRateLimiter({ windowMs: 60 * 1000, limit: 5, skipSuccessfulRequests: true, prefix: "rl:auth" });
const otpLimiter = createRateLimiter({ windowMs: 60 * 1000, limit: 3, prefix: "rl:otp" });

export let authRouter = Router({
  caseSensitive: true,
  strict: true,
  mergeParams: true,
})


authRouter.post("/signUp", authLimiter, validator(signupSchema), async (req, res, next) => {

  await us.signUp(req.validate.body)

  return successResponce({
    res, status: 200, message: "user created succesfully but confirm your email "
  })
})

authRouter.post(["/login", "/logIn"], authLimiter, validator(loginSchema), async (req, res, next) => {
  let token = await us.logIn(req.validate.body)

  return successResponce({ res, status: 201, message: "loged in succesfully", data: token })
})

authRouter.post("/rotate-token", auth({ tokenType: tokenTypeEnum.refresh }), async (req, res, next) => {
  const tokens = await us.rotateToken({ user: req.user, payload: req.payload })
  return successResponce({
    res,
    data: tokens,
    message: "token rotated"
  });
})

authRouter.post("/login/google", validator(googleLoginSchema), async (req, res, next) => {
  const issuer = `${req.protocol}://${req.get("host")}`;
  const { tokens, status } = await us.loginWithGoogle({
    idToken: req.validate.body.idToken,
    issuer,
  });

  return successResponce({
    res,
    status,
    message: status == 200 ? "User logged in" : "User created",
    data: { tokens },
  });
});

authRouter.patch("/confirm/email", authLimiter, validator(confirmEmailSchema), async (req, res, next) => {


  await us.confermEmail({ otp: req.validate.body.otp, email: req.validate.body.email })

  return successResponce({
    res, status: 200, message: "email confermed successfully"
  })


})


authRouter.post("/resend-otp", otpLimiter, validator(resendOtpSchema), async (req, res, next) => {

  let { email, subject } = req.validate.body

  await us.resendOtp({ email, subject })
  return successResponce({
    res,
    message: "New otp sent",
  });
})


authRouter.post("/logout", auth({ tokenType: tokenTypeEnum.refresh }), async (req, res, next) => {

  await us.logOut({
    payload: req.payload,
    action: req.body.action
  })

  successResponce({ res, message: "loged out successfully" })
})

authRouter.post("/forgetPassword", otpLimiter, validator(sendOtpSchema), async (req, res, next) => {

  let { email } = req.validate.body
  await us.forgetPassword({ email, subject: subjectEnum.forgetPassword })
  successResponce({ res, message: "otp sent" })
})


authRouter.post("/verifyForgetPasswordOTP", authLimiter, validator(verifyOtpSchema), async (req, res, next) => {

  await us.verifyForgetPasswordOTP({ otp: req.validate.body.otp, email: req.validate.body.email })

  return successResponce({
    res, status: 200, message: "ok"
  })
})


authRouter.patch("/reset-password", authLimiter, validator(resetPasswordSchema), async (req, res, next) => {
  let { password, otp, email } = req.validate.body
  await us.resetPassword({ newPassword: password, email, otp })
  return successResponce({
    res, status: 201, message: "password reseted succesfully"
  })
})
